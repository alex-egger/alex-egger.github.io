<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { notes } from '#lib/notes.js';
	import { sessions } from '#lib/sessions.js';
	import { palette, terminal } from '#lib/state.svelte.js';
	import { site } from '#lib/site.js';

	// The commands, as the TUI has them: `/` opens them from anywhere, and a few words find one.
	// It only ever goes where the site already goes; it is a quicker way round.
	type Command = { label: string; hint?: string; out?: boolean; run: () => void };

	let panel = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let query = $state('');
	let chosen = $state(0);

	const play = (id: string) => () => {
		// The terminal is on the home page; from anywhere else, go there first and it picks it up.
		if (page.url.pathname === '/') return void (terminal.wanted = id);
		void goto('/').then(() => (terminal.wanted = id));
	};

	const commands = $derived<Command[]>([
		{ label: 'Home', hint: '/', run: () => void goto('/') },
		{ label: 'Résumé', hint: '/resume/', run: () => void goto('/resume/') },
		{ label: 'PlanSmart', hint: '/plansmart/', run: () => void goto('/plansmart/') },
		{ label: 'Notes', hint: '/notes/', run: () => void goto('/notes/') },
		...notes.map((note) => ({
			label: note.title,
			hint: `/notes/${note.slug}/`,
			run: () => void goto(`/notes/${note.slug}/`)
		})),
		...sessions.map((session, index) => ({
			label: `Play refinery: ${session.title}`,
			hint: String(index + 1),
			run: play(session.id)
		})),
		{ label: 'Email me', hint: 'mailto', run: () => void (location.href = `mailto:${site.email}`) },
		{ label: 'refinery on GitHub', hint: '↗', out: true, run: () => window.open(site.refinery, '_blank', 'noopener') }
	]);

	// The letters of the query, in order and near each other, score best.
	function score(text: string, needle: string): number {
		const hay = text.toLowerCase();
		let at = -1;
		let previous = -2;
		let total = 0;
		for (const letter of needle) {
			at = hay.indexOf(letter, at + 1);
			if (at < 0) return -1;
			total += 1 + (at === previous + 1 ? 3 : 0);
			previous = at;
		}
		return total;
	}

	const matches = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		const found = needle
			? commands
					.map((command) => ({ command, rank: score(command.label, needle) }))
					.filter((item) => item.rank > 0)
					.sort((a, b) => b.rank - a.rank)
					.map((item) => item.command)
			: commands;
		return { found, needle };
	});

	$effect(() => {
		matches.found;
		chosen = Math.min(chosen, Math.max(0, matches.found.length - 1));
	});

	// The chosen row stays in view.
	$effect(() => {
		chosen;
		panel?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
	});

	// While the palette is open it holds the page still, and when it closes the focus goes back.
	let held: HTMLElement | null = null;
	$effect(() => {
		if (!palette.open) return;
		held = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		query = '';
		chosen = 0;
		const overflow = document.documentElement.style.overflow;
		document.documentElement.style.overflow = 'hidden';
		const frame = requestAnimationFrame(() => {
			panel?.classList.add('in');
			input?.focus();
		});
		return () => {
			cancelAnimationFrame(frame);
			document.documentElement.style.overflow = overflow;
			held?.focus?.();
		};
	});

	function openOn(event: KeyboardEvent) {
		if (palette.open) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
		const key = event.key.toLowerCase();
		if (key === '/' || (key === 'k' && (event.metaKey || event.ctrlKey))) {
			event.preventDefault();
			palette.open = true;
		}
	}

	function onKey(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			palette.open = false;
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const count = matches.found.length;
			if (!count) return;
			const step = event.key === 'ArrowDown' ? 1 : -1;
			chosen = (chosen + step + count) % count;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const command = matches.found[chosen];
			if (!command) return;
			palette.open = false;
			if (command.out) command.run();
			else void Promise.resolve(command.run());
		}
	}
</script>

<svelte:window onkeydown={openOn} />

{#if palette.open}
	<button
		class="palette-backdrop"
		tabindex="-1"
		aria-label="Close the commands"
		onclick={() => (palette.open = false)}
	></button>
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="palette"
		role="dialog"
		aria-modal="true"
		aria-label="Commands"
		tabindex="-1"
		bind:this={panel}
		onkeydown={onKey}
		data-in
	>
		<div class="palette-line">
			<span class="palette-prompt" aria-hidden="true">❯</span>
			<input
				bind:this={input}
				bind:value={query}
				oninput={() => (chosen = 0)}
				placeholder="Type a command"
				aria-label="Type a command"
				autocomplete="off"
				spellcheck="false"
			/>
			<kbd>esc</kbd>
		</div>
		<ul class="palette-list" role="listbox" aria-label="Commands">
			{#each matches.found as command, index (command.label)}
				<li>
					<button
						class="palette-item"
						class:chosen={index === chosen}
						role="option"
						aria-selected={index === chosen}
						onclick={() => {
							palette.open = false;
							command.run();
						}}
						onmouseenter={() => (chosen = index)}
					>
						<span class="palette-mark" aria-hidden="true">●</span>
						<span>{command.label}</span>
						{#if command.hint}<span class="label palette-hint">{command.hint}</span>{/if}
					</button>
				</li>
			{:else}
				<li class="palette-empty" role="status">
					Nothing matches “{matches.needle}”. Try <button class="link" onclick={() => (query = '')}>the whole list</button>.
				</li>
			{/each}
		</ul>
		<div class="palette-foot label" aria-hidden="true">↑↓ choose · enter open · esc close</div>
	</div>
{/if}
