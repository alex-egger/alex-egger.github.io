<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion, savesData } from '#lib/motion/env.js';
	import type { Session } from '#lib/sessions.js';
	import { palette, terminal } from '#lib/state.svelte.js';
	import { loadCast, type Cast } from '#lib/terminal/cast.js';
	import { HOLD_END, Replay, type ReplayState } from '#lib/terminal/replay.js';

	// refinery on screen, driven. A real session is replayed in a terminal emulator, byte for byte,
	// and where a call asked for an answer the replay asks too: the `y` is the visitor's. With no
	// script, or with reduced motion, the poster stands in until Play is pressed.
	let {
		sessions,
		caption,
		note,
		wide = false,
		class: className
	}: { sessions: Session[]; caption: string; note: string; wide?: boolean; class?: string } = $props();

	type XTerm = import('@xterm/xterm').Terminal;

	// The TUI's own palette, so that the emulator's screen is the same ink as the frame around it.
	const THEME = {
		background: '#171717',
		foreground: '#e4e4e1',
		// The cursor is the site's, not the TUI's: white, like everything else the page draws.
		cursor: '#ffffff',
		cursorAccent: '#171717',
		selectionBackground: '#3a3d42'
	};
	const SPEEDS = [1, 1.5, 2];
	// How long a call waits before the replay answers it for a visitor who does not.
	const ANSWERED_FOR_YOU = 9;
	// How long a pressed key stays on the deck.
	const KEY_LINGERS = 1600;

	let screen: HTMLDivElement;
	let host: HTMLDivElement;
	let current = $state(0);
	// The emulator is up and holds a frame; until then the poster is what shows.
	let live = $state(false);
	let status = $state<ReplayState>('idle');
	let gate = $state<string | null>(null);
	let answeredForYou = $state(false);
	let position = $state(0);
	let duration = $state(0);
	let speed = $state(1);
	let pressed = $state<{ key: string; id: number }[]>([]);
	let failed = $state(false);

	let term: XTerm | undefined;
	let resize: ResizeObserver | undefined;
	let replay: Replay | undefined;
	let emulator: Promise<XTerm> | undefined;
	const casts = new Map<string, Cast>();
	let inView = false;
	// A pause is the visitor's: scrolling away and back does not start the replay over.
	let userPaused = false;
	// What "always" was said for, kept the way the TUI keeps it: that tool does not ask again this run.
	let alwaysFor: string | null = null;
	let answerTimer = 0;
	let holdTimer = 0;
	let keyTimer = 0;
	let nextKey = 0;

	const session = $derived(sessions[current] ?? sessions[0]);
	// The shell has no "always": a command is arbitrary, so it asks every time.
	const alwaysOffered = $derived(gate !== null && !gate.startsWith('shell '));
	// Nothing moves on its own: the system asks for less movement, or the connection is paying.
	// Asked of the browser once the page is live.
	let still = false;


	onMount(() => {
		still = prefersReducedMotion() || savesData();
		const observer = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting && entry.intersectionRatio >= 0.2;
				if (!replay) return;
				if (inView && !userPaused) replay.play();
				if (!inView) replay.pause();
			},
			{ threshold: [0, 0.2, 0.6] }
		);
		observer.observe(screen);
		resize = new ResizeObserver(() => {
			// Before the frame is drawn, so that the grid is never seen at the wrong size. It is asked
			// again once the fit is set, and then, nothing having changed, it is at rest.
			if (term) fit(term);
		});
		resize.observe(screen);
		if (!still) void start();
		return () => {
			observer.disconnect();
			resize?.disconnect();
			resize = undefined;
			replay?.destroy();
			clearTimeout(answerTimer);
			clearTimeout(holdTimer);
			term?.dispose();
		};
	});

	async function start() {
		if (!emulator) emulator = open();
		try {
			await emulator;
		} catch (error) {
			console.error('The terminal could not start.', error);
			failed = true;
		}
	}

	async function open(): Promise<XTerm> {
		await typeface();
		const [{ Terminal }] = await Promise.all([
			import('@xterm/xterm'),
			import('@xterm/xterm/css/xterm.css')
		]);
		term = new Terminal({
			cols: 110,
			rows: 24,
			fontFamily: TYPE,
			fontSize: 15,
			// The rows as close together as the emulator allows; what is left over is scaled away.
			lineHeight: 1,
			theme: THEME,
			cursorStyle: 'bar',
			cursorBlink: true,
			// A window on the session, as the TUI's own viewport is: what scrolls out is gone.
			scrollback: 0,
			disableStdin: true,
			drawBoldTextInBrightColors: false,
			minimumContrastRatio: 1
		});
		term.open(host);
		// The emulator measures its cells again once its type has arrived, and the grid with them.
		if (term.element) resize?.observe(term.element);
		await load(term);
		return term;
	}

	// The type first, so that the emulator measures the cells with it.
	function typeface(): Promise<unknown> {
		if (!document.fonts) return Promise.resolve();
		return Promise.race([
			document.fonts.load("15px 'Geist Mono Variable'"),
			new Promise((resolve) => setTimeout(resolve, 1500))
		]);
	}

	// Another session picked, or the same one asked for again: it is loaded and starts.
	$effect(() => {
		const id = session.id;
		if (emulator) emulator.then((t) => load(t, id)).catch(() => {});
	});

	// The palette can ask for a session by name.
	$effect(() => {
		const wanted = terminal.wanted;
		if (wanted === null) return;
		const index = sessions.findIndex((candidate) => candidate.id === wanted);
		terminal.wanted = null;
		if (index < 0) return;
		screen.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
		pick(index);
	});

	async function load(t: XTerm, id = session.id): Promise<void> {
		const which = sessions.find((candidate) => candidate.id === id);
		if (!which) return;
		let cast = casts.get(id);
		try {
			if (!cast) {
				cast = await loadCast(which.src);
				casts.set(id, cast);
			}
		} catch (error) {
			console.error('The session could not be loaded.', error);
			failed = true;
			return;
		}
		if (t !== term) return;
		replay?.destroy();
		t.resize(cast.width, cast.height);
		fit(t);
		replay = new Replay(
			{
				write: (data) => t.write(data),
				writeNow: (data) => t.write(data),
				// A reset is written too, as the terminal's own reset sequence, so that it keeps its place in the queue.
				reset: () => t.write('\x1bc')
			},
			cast
		);
		replay.onChange = (next) => {
			status = next;
			if (next === 'ended') hold();
		};
		replay.onGate = (text) => ask(text);
		replay.onKey = (key) => pressedNow(key);
		replay.onProgress = (at, of) => {
			position = at;
			duration = of;
		};
		live = true;
		userPaused = false;
		alwaysFor = null;
		replay.restart();
	}

	// The screen is 1100 by 496, whatever its width: the type is sized so that the grid is as wide
	// as the screen. The emulator will not set a row closer together than the type's own line, and
	// this type runs a little taller than the frame, so what is left over is scaled away and centred.
	const FRAME = 496 / 1100;
	const TYPE = "'Geist Mono Variable', ui-monospace, 'DejaVu Sans Mono', Menlo, Consolas, monospace";
	function fit(t: XTerm) {
		const width = screen.clientWidth;
		const grid = host.querySelector<HTMLElement>('.xterm-screen');
		if (!width || !t.element || !grid?.offsetHeight) return;
		const fontSize = width / (t.cols * measureType());
		// Set only when it changes, so that the observer's second look is the last.
		if (Math.abs((t.options.fontSize ?? 0) - fontSize) > 0.01) t.options.fontSize = fontSize;
		// Asked of the emulator's own layout, so that it holds however tall its cells came out.
		const scale = (width * FRAME) / grid.offsetHeight;
		t.element.style.transform = scale < 0.999 ? `scale(${scale})` : '';
		t.element.style.transformOrigin = 'top left';
		const left = (width - grid.offsetWidth * scale) / 2;
		t.element.style.left = left > 0.5 ? `${left}px` : '';
	}

	// How wide a cell is for this type, measured the way the emulator measures it: as wide as its
	// widest letter. Asked of the type itself, so that it does not depend on what the emulator has
	// measured or when.
	function measureType(): number {
		const context = document.createElement('canvas').getContext('2d');
		if (!context) return 0.6;
		context.font = `20px ${TYPE}`;
		return context.measureText('M').width / 20 || 0.6;
	}

	function ask(text: string | null) {
		gate = text;
		clearTimeout(answerTimer);
		if (text === null) return;
		answeredForYou = false;
		// Already said "always" for this tool: the call goes through, as it would in the TUI.
		if (alwaysFor && text.startsWith(alwaysFor + ' ')) return void replay?.approve();
		answerTimer = setTimeout(() => {
			if (replay?.approve()) answeredForYou = true;
		}, ANSWERED_FOR_YOU * 1000);
	}

	function hold() {
		clearTimeout(holdTimer);
		holdTimer = setTimeout(() => {
			alwaysFor = null;
			if (replay && inView && !userPaused) replay.restart();
		}, HOLD_END * 1000);
	}

	function pressedNow(key: string) {
		pressed = [...pressed, { key, id: nextKey++ }];
		clearTimeout(keyTimer);
		keyTimer = setTimeout(() => {
			pressed = [];
		}, KEY_LINGERS);
	}

	function allow(key = 'y') {
		if (key === 'a' && !alwaysOffered) return;
		clearTimeout(answerTimer);
		userPaused = false;
		if (key === 'a') alwaysFor = gate?.split(' ')[0] ?? null;
		if (replay?.approve()) pressedNow(key);
	}

	// A pause is kept across scrolling; a start by hand is the visitor's, so the system's wish
	// for stillness no longer holds it. From the end it starts over, and a new run asks again.
	function toggle() {
		if (!replay) return void start();
		if (replay.state === 'ended') alwaysFor = null;
		userPaused = replay.state === 'playing';
		replay.toggle();
	}
	function pick(index: number) {
		userPaused = false;
		current = index;
		if (!emulator) void start();
	}

	function scrub(event: Event) {
		const input = event.currentTarget;
		if (!(input instanceof HTMLInputElement)) return;
		replay?.seek(Number(input.value));
	}

	function cycleSpeed() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		if (replay) replay.speed = speed;
	}

	function clock(seconds: number): string {
		const whole = Math.floor(seconds);
		return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
	}

	// While a call waits, `y` is the page's key too, as it is the TUI's. Elsewhere the keys are the
	// browser's, unless the screen itself has the focus.
	function onWindowKey(event: KeyboardEvent) {
		if (palette.open || !inView || replay?.state !== 'waiting') return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, select, [contenteditable="true"], a, button')) return;
		if (event.key === 'y' || event.key === 'a' || event.key === 'Enter') {
			event.preventDefault();
			allow(event.key);
		}
	}

	function onTermKey(event: KeyboardEvent) {
		if (!replay) return;
		if (replay.state === 'waiting' && (event.key === 'y' || event.key === 'a' || event.key === 'Enter')) {
			event.preventDefault();
			allow(event.key);
		} else if (event.key === ' ') {
			event.preventDefault();
			toggle();
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			replay.seek(replay.position + (event.key === 'ArrowRight' ? 4 : -4));
		} else if (/^[1-9]$/.test(event.key) && Number(event.key) <= sessions.length) {
			event.preventDefault();
			pick(Number(event.key) - 1);
		}
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<figure
	class="terminal {className ?? ''}"
	class:terminal-wide={wide}
	class:terminal-live={live}
	data-in
>
		<div class="screen-col" style="--aspect: 1100 / 496">
			<div class="stage">
				<div class="bezel">
					<div class="screen" bind:this={screen}>
						<img
							class="poster"
							src={session.poster}
							width="1100"
							height="496"
							alt={session.alt}
							loading={wide ? 'eager' : 'lazy'}
							decoding="async"
							hidden={live}
						/>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<!-- A terminal is an application: it takes the focus, and its keys are its own. -->
						<div
							class="term"
							bind:this={host}
							role="application"
							tabindex="0"
							aria-label="refinery, replayed in a terminal. When a call asks, press y to allow it. Space pauses."
							onkeydown={onTermKey}
						></div>
					</div>
				</div>

				{#if gate !== null}
					<div class="gate" role="status">
						<span class="gate-dot" aria-hidden="true"></span>
						<p>
							{#if answeredForYou}
								{gate}, then allowed for you. The next one is yours to answer.
							{:else}
								{gate}. Waiting for you:
							{/if}
						</p>
						{#if !answeredForYou}
							<button class="key" onclick={() => allow('y')}><kbd>y</kbd> allow</button>
							{#if alwaysOffered}
								<button class="key" onclick={() => allow('a')}><kbd>a</kbd> always</button>
							{/if}
						{/if}
					</div>
				{/if}
			</div>

			<div class="controls label">
			<div class="tabs" role="tablist" aria-label="Sessions">
				{#each sessions as candidate, index (candidate.id)}
					<button
						class="tab"
						role="tab"
						aria-selected={index === current}
						onclick={() => pick(index)}
					>
						<span class="tab-num" aria-hidden="true">{index + 1}</span>{candidate.title}
					</button>
				{/each}
			</div>
			<div class="deck">
				<span class="keys" aria-hidden="true">
					{#each pressed as item (item.id)}
						<kbd>{item.key}</kbd>
					{/each}
				</span>
				<button
					class="play"
					onclick={toggle}
					aria-label={status === 'playing' ? 'Pause' : 'Play'}
					disabled={failed}
				>
					<span aria-hidden="true">{status === 'playing' ? '❚❚' : '▶'}</span>
				</button>
				<input
					class="scrub"
					type="range"
					min="0"
					max={Math.max(duration, 0.01)}
					step="0.01"
					value={position}
					oninput={scrub}
					aria-label="Where the replay is"
					disabled={failed || !live}
				/>
				<span class="time tabular-nums">{clock(position)} / {clock(duration)}</span>
				<button class="speed" onclick={cycleSpeed} aria-label="Playback speed, {speed} times">
					{speed}×
				</button>
			</div>
		</div>
	</div>
	<figcaption
		class="screen-col label mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-muted-dark"
	>
		<span>{caption}</span>
		<span>{note} · {session.note}</span>
	</figcaption>
</figure>
