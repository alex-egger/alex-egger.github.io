<script lang="ts">
	import { commandsFor } from '#lib/palette/commands.js';
	import { search } from '#lib/palette/search.js';
	import type { Command } from '#lib/palette/types.js';
	import { palette } from '#lib/state.svelte.js';
	import PaletteList from './PaletteList.svelte';

	// The commands, as the TUI has them: `/` opens them from anywhere, and a few words find one.
	// What the commands are, and how a query is matched, are in src/lib/palette; this holds only
	// the window: that it is open, what has been typed, and which row is chosen.
	let panel = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let query = $state('');
	let chosen = $state(0);

	const commands = $derived(commandsFor());
	const found = $derived(search(commands, query));

	// A new list can be shorter than the row that was chosen, so the row on screen is worked out
	// rather than remembered: `chosen` is what the visitor last picked, `row` is where that
	// lands in the list as it stands.
	const row = $derived(Math.min(chosen, Math.max(0, found.length - 1)));

	// The chosen row stays in view. Reading `row` is what makes this run when it moves.
	$effect(() => {
		panel
			?.querySelectorAll<HTMLElement>('[role="option"]')
			[row]?.scrollIntoView({ block: 'nearest' });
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
		/*
		 * On a phone the keyboard takes the lower part of the window, and a window fixed to the page
		 * does not know it. The part of the window still showing is watched, and the palette is kept
		 * inside it, so that no row is hidden under the keyboard.
		 */
		const view = window.visualViewport;
		const fit = () => {
			if (!view || !panel) return;
			const top = parseFloat(getComputedStyle(panel).top);
			panel.style.maxHeight = `${Math.max(160, view.height - top - 16)}px`;
		};
		fit();
		view?.addEventListener('resize', fit);
		view?.addEventListener('scroll', fit);
		return () => {
			cancelAnimationFrame(frame);
			view?.removeEventListener('resize', fit);
			view?.removeEventListener('scroll', fit);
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
			const count = found.length;
			if (!count) return;
			const step = event.key === 'ArrowDown' ? 1 : -1;
			chosen = (row + step + count) % count;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const command = found[row];
			if (command) run(command);
		}
	}

	function run(command: Command) {
		palette.open = false;
		if (command.out) command.run();
		else void Promise.resolve(command.run());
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
		<PaletteList
			commands={found}
			chosen={row}
			needle={query.trim()}
			onpick={run}
			onhover={(index) => (chosen = index)}
			onreset={() => (query = '')}
		/>
		<div class="palette-foot label" aria-hidden="true">↑↓ choose · enter open · esc close</div>
	</div>
{/if}
