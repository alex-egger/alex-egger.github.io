<script lang="ts">
	import PageBand from '#lib/components/ui/PageBand.svelte';
</script>

<PageBand label="404" title="Nothing is here.">
	<p class="mt-5 max-w-xl text-lg leading-relaxed text-muted-dark">
		The address may be wrong, or the page has moved.
	</p>
	<p class="label mt-8 flex flex-wrap gap-x-6 gap-y-2">
		<a class="link" href="/">← Home</a>
		<a class="link" href="/notes/">Notes</a>
	</p>
</PageBand>
