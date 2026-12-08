<script lang="ts">
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const Content = $derived(data.content);
</script>

<svelte:head>
	<title>{data.note.title} · {site.name}</title>
	<meta name="description" content={data.note.description} />
	<meta property="og:title" content={data.note.title} />
	<meta property="og:description" content={data.note.description} />
</svelte:head>

<PageBand label={`Note · ${formatDate(data.note.date)}`} title={data.note.title} />

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Content />
	</div>
	<p class="label">
		<a class="link" href="/notes/">← All notes</a>
	</p>
</article>
