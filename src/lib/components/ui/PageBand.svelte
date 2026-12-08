<script lang="ts">
	import type { Snippet } from 'svelte';

	// A reading page opens with its title in a band: a small mono label, the title, and whatever
	// else belongs under it. Every reading page opens the same way, so they all open with this.
	let { label, title, children }: { label: string; title: string; children?: Snippet } = $props();
</script>

<header class="band grain">
	<div class="wrap py-12 sm:py-20" data-in-children>
		<p class="tag">{label}</p>
		<h1 class="display-md mt-4 max-w-4xl">{title}</h1>
		{#if children}{@render children()}{/if}
	</div>
</header>
