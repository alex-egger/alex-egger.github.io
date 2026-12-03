<script lang="ts">
	import type { Snippet } from 'svelte';

	// One section of a page: a small mono label on the left, with its number if it has one, and
	// the content on the right. A numbered section also tells the readout where you are.
	let {
		label,
		index,
		roomy = false,
		children
	}: { label: string; index?: string; roomy?: boolean; children: Snippet } = $props();
</script>

<div
	class="row"
	class:row-roomy={roomy}
	data-in
	data-draw
	data-section={index ? `${index} · ${label}` : undefined}
>
	<h2 class="row-label label">
		{#if index}<span class="row-index" aria-hidden="true">{index}</span>{/if}{label}
	</h2>
	<div class="min-w-0">
		{@render children()}
	</div>
</div>
