<script lang="ts">
	import type { Snippet } from 'svelte';

	// One row of the label grid: a small mono label on the left, the content on the right.
	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div
	class="grid gap-x-8 gap-y-3 border-t border-line py-8 sm:grid-cols-[8rem_1fr] md:grid-cols-[10rem_1fr] print:grid-cols-[5rem_1fr] print:py-3"
>
	<h2 class="label pt-1.5 text-muted">{label}</h2>
	<div class="min-w-0">
		{@render children()}
	</div>
</div>
