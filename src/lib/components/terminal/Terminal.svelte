<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion, savesData } from '#lib/motion/env.js';
	import type { Session } from '#lib/sessions.js';
	import { palette, terminal } from '#lib/state.svelte.js';
	import { TerminalController } from '#lib/terminal/controller.svelte.js';
	import { createEmulator, fitEmulator } from '#lib/terminal/emulator.js';
	import { watchPane } from '#lib/terminal/pane.js';
	import TerminalDeck from './TerminalDeck.svelte';

	// refinery on screen, driven. A real session is replayed in a terminal emulator, byte for byte,
	// and where a call asked for an answer the replay asks too: the `y` is the visitor's. With no
	// script, or with reduced motion, the poster stands in until Play is pressed.
	//
	// This file is the frame and nothing more: it puts the emulator in the screen, watches for the
	// screen coming into view, and hands what the visitor does to the controller, which holds the
	// replay's state in src/lib/terminal/controller.svelte.ts.
	let {
		sessions,
		caption,
		note,
		wide = false,
		class: className
	}: {
		sessions: Session[];
		caption: string;
		note: string;
		wide?: boolean;
		class?: string;
	} = $props();

	type XTerm = import('@xterm/xterm').Terminal;

	const SPEEDS = [1, 1.5, 2];

	let screen: HTMLDivElement;
	let host: HTMLDivElement;
	let current = $state(0);
	let speed = $state(1);
	let control = $state<TerminalController>();

	let term: XTerm | undefined;
	let resize: ResizeObserver | undefined;
	let emulator: Promise<XTerm> | undefined;
	// Nothing moves on its own: the system asks for less movement, or the connection is paying.
	// Asked of the browser once the page is live.
	let still = false;

	const session = $derived(sessions[current] ?? sessions[0]);

	onMount(() => {
		still = prefersReducedMotion() || savesData();
		const observer = new IntersectionObserver(
			([entry]) => {
				control?.setInView(entry.isIntersecting && entry.intersectionRatio >= 0.2);
			},
			{ threshold: [0, 0.2, 0.6] }
		);
		observer.observe(screen);
		resize = new ResizeObserver(() => {
			if (term) fitEmulator(term, host);
		});
		resize.observe(screen);
		// On a phone the screen is a window on a pane wider than itself; this is what says so.
		const stopPane = watchPane(screen);
		// The emulator is the largest thing the page loads and nothing on it is needed to read the
		// page, since the poster stands in until it is up. So it is fetched once the first frame is
		// out and the browser has an idle moment, rather than while the page is still arriving.
		const stopStarting = still ? () => {} : afterPaint(() => void start());
		return () => {
			stopStarting();
			observer.disconnect();
			stopPane();
			resize?.disconnect();
			resize = undefined;
			control?.destroy();
			term?.dispose();
		};
	});

	/** Once the first frame is out and the browser has a moment to itself. */
	function afterPaint(run: () => void): () => void {
		let stopIdle = () => {};
		const frame = requestAnimationFrame(() => {
			if (typeof requestIdleCallback === 'function') {
				const handle = requestIdleCallback(run, { timeout: 1500 });
				stopIdle = () => cancelIdleCallback(handle);
			} else {
				const handle = window.setTimeout(run, 250);
				stopIdle = () => clearTimeout(handle);
			}
		});
		return () => {
			cancelAnimationFrame(frame);
			stopIdle();
		};
	}

	async function start() {
		if (!emulator) emulator = open();
		try {
			await emulator;
		} catch (error) {
			console.error('The terminal could not start.', error);
			if (control) control.failed = true;
		}
	}

	async function open(): Promise<XTerm> {
		const t = await createEmulator(host);
		term = t;
		// The emulator measures its cells again once its type has arrived, and the grid with them.
		if (t.element) resize?.observe(t.element);
		const controller = new TerminalController(
			{
				write: (data) => t.write(data),
				writeNow: (data) => t.write(data),
				// A reset is written too, as the terminal's own reset sequence, so that it keeps its
				// place in the queue.
				reset: () => t.write('\x1bc')
			},
			sessions
		);
		controller.oncast = (cast) => {
			t.resize(cast.width, cast.height);
			fitEmulator(t, host);
		};
		control = controller;
		await controller.load(session.id);
		return t;
	}

	// Another session picked, or the same one asked for again: it is loaded and starts.
	$effect(() => {
		const id = session.id;
		if (emulator) emulator.then(() => control?.load(id)).catch(() => {});
	});

	// The palette can ask for a session by name.
	$effect(() => {
		const wanted = terminal.wanted;
		if (wanted === null) return;
		const index = sessions.findIndex((candidate) => candidate.id === wanted);
		terminal.wanted = null;
		if (index < 0) return;
		screen.scrollIntoView({
			block: 'center',
			behavior: prefersReducedMotion() ? 'auto' : 'smooth'
		});
		pick(index);
	});

	function toggle() {
		// Nothing is loaded yet: the visitor asked for it, so it is worth loading now rather than
		// at the next idle moment.
		if (!control?.ready) return void start();
		control.toggle();
	}

	function pick(index: number) {
		current = index;
		control?.pick();
		if (!emulator) void start();
	}

	function scrub(event: Event) {
		const input = event.currentTarget;
		if (!(input instanceof HTMLInputElement)) return;
		control?.seek(Number(input.value));
	}

	function cycleSpeed() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		control?.setSpeed(speed);
	}

	// While a call waits, `y` is the page's key too, as it is the TUI's. Elsewhere the keys are the
	// browser's, unless the screen itself has the focus.
	function onWindowKey(event: KeyboardEvent) {
		if (palette.open || !control?.waiting) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, select, [contenteditable="true"], a, button')) return;
		if (event.key === 'y' || event.key === 'a' || event.key === 'Enter') {
			event.preventDefault();
			control.allow(event.key);
		}
	}

	function onTermKey(event: KeyboardEvent) {
		if (!control?.ready) return;
		if (control.waiting && (event.key === 'y' || event.key === 'a' || event.key === 'Enter')) {
			event.preventDefault();
			control.allow(event.key);
		} else if (event.key === ' ') {
			event.preventDefault();
			toggle();
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			control.step(event.key === 'ArrowRight' ? 4 : -4);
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
	data-live={control?.status === 'playing' || control?.status === 'waiting' ? '' : undefined}
	data-in
>
	<div class="screen-col" style="--aspect: 1100 / 496">
		<div class="stage">
			<div class="bezel">
				<div class="screen" bind:this={screen}>
					<!--
						The pane is the grid at a size the type can be read at. The screen is a window
						on it, and where the page is narrower the window scrolls rather than the type
						shrinking: see the pane's width in src/styles/terminal.css.
					-->
					<div class="pane">
						<img
							class="poster"
							src={session.poster}
							width="1100"
							height="496"
							alt={session.alt}
							loading={wide ? 'eager' : 'lazy'}
							decoding="async"
							fetchpriority={wide ? 'high' : 'auto'}
							hidden={control?.live ?? false}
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
						<!--
							Once the emulator is up the poster is hidden, and with it the only
							description of what is on the screen. The description is kept here for as
							long as the poster is gone, so that the terminal is not an opaque canvas.
						-->
						{#if control?.live}
							<p class="sr-only">{session.alt}</p>
						{/if}
					</div>
				</div>
			</div>
			<p class="pane-hint label" aria-hidden="true">Scroll the screen for the rest of it →</p>

			{#if control?.gate != null}
				<div class="gate" role="status">
					<span class="gate-dot" aria-hidden="true"></span>
					<p>
						{#if control.answeredForYou}
							{control.gate}, then allowed for you. The next one is yours to answer.
						{:else}
							{control.gate}. Waiting for you:
						{/if}
					</p>
					{#if !control.answeredForYou}
						<button class="key" onclick={() => control?.allow('y')}><kbd>y</kbd> allow</button>
						{#if control.alwaysOffered}
							<button class="key" onclick={() => control?.allow('a')}><kbd>a</kbd> always</button>
						{/if}
					{/if}
				</div>
			{/if}
		</div>

		<TerminalDeck
			{sessions}
			{current}
			status={control?.status ?? 'idle'}
			position={control?.position ?? 0}
			duration={control?.duration ?? 0}
			{speed}
			pressed={control?.pressed ?? []}
			live={control?.live ?? false}
			failed={control?.failed ?? false}
			onpick={pick}
			ontoggle={toggle}
			onscrub={scrub}
			oncycle={cycleSpeed}
		/>
	</div>
	<figcaption
		class="screen-col label mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-muted-dark"
	>
		<span>{caption}</span>
		<span>{note} · {session.note}</span>
	</figcaption>
</figure>
