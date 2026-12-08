<script lang="ts">
	import Writeup, { metadata } from '../../content/plansmart.md';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';
</script>

<svelte:head>
	<title>{metadata.title} · {site.name}</title>
	<meta name="description" content={metadata.description} />
	<meta property="og:title" content={metadata.title} />
	<meta property="og:description" content={metadata.description} />
</svelte:head>

<PageBand label={`Write-up · ${formatDate(metadata.date)}`} title={metadata.title} />

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Writeup />
	</div>
	<p class="label">
		<a class="link" href="/">← Home</a>
		<span aria-hidden="true"> · </span>
		<a class="link" href="/notes/">More writing</a>
	</p>
</article>
