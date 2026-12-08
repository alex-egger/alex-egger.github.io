<script lang="ts">
	import type { Command } from '#lib/palette/types.js';

	// The rows under the line: the commands that answer the query, with the chosen one lit. It draws
	// what it is given and says which row was taken; which row is chosen is the palette's business.
	type Props = {
		commands: Command[];
		chosen: number;
		needle: string;
		onpick: (command: Command) => void;
		onhover: (index: number) => void;
		onreset: () => void;
	};

	let { commands, chosen, needle, onpick, onhover, onreset }: Props = $props();
</script>

<ul class="palette-list" role="listbox" aria-label="Commands">
	{#each commands as command, index (command.label)}
		<li>
			<button
				class="palette-item"
				class:chosen={index === chosen}
				role="option"
				aria-selected={index === chosen}
				onclick={() => onpick(command)}
				onmouseenter={() => onhover(index)}
			>
				<span class="palette-mark" aria-hidden="true">●</span>
				<span>{command.label}</span>
				{#if command.hint}<span class="label palette-hint">{command.hint}</span>{/if}
			</button>
		</li>
	{:else}
		<li class="palette-empty" role="status">
			Nothing matches “{needle}”. Try
			<button class="link" onclick={onreset}>the whole list</button>.
		</li>
	{/each}
</ul>
