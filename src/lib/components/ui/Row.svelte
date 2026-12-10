<script lang="ts">
	import type { Snippet } from 'svelte';

	// One section of a page: a small mono label on the left, with its number if it has one, and
	// the content on the right. A numbered section also tells the readout where you are. A wide
	// section stands its label above the content instead, which gives the content the whole
	// column: it is how a page gives one section more weight than the rows around it.
	let {
		label,
		index,
		roomy = false,
		wide = false,
		children
	}: {
		label: string;
		index?: string;
		roomy?: boolean;
		wide?: boolean;
		children: Snippet;
	} = $props();
</script>

<div
	class="row"
	class:row-roomy={roomy}
	class:row-wide={wide}
	data-in
	data-draw
	data-section={index ? `${index} · ${label}` : undefined}
>
	<!--
		The number is drawn by the stylesheet rather than written here. It is decoration: it was
		already hidden from assistive technology, and in the text of the page it made a label read
		as "01Why" to anything that reads a page as words.
	-->
	<h2 class="row-label tag" data-index={index}>{label}</h2>
	<div class="min-w-0">
		{@render children()}
	</div>
</div>
