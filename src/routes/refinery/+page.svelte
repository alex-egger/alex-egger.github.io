<script lang="ts">
	import Writeup, { metadata } from '../../content/refinery.md';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import { formatDate } from '#lib/piece.js';
	import { previews, site } from '#lib/site.js';
	import { article, refineryCode } from '#lib/structured.js';
</script>

<svelte:head>
	<title>{metadata.title} · {site.name}</title>
	<meta name="description" content={metadata.description} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={metadata.title} />
	<meta property="og:description" content={metadata.description} />
	<meta property="article:published_time" content={metadata.date} />
	<meta property="article:author" content={site.name} />
	<!-- Svelte leaves a non-JavaScript script tag as raw text, so the tag has to go out whole. -->
	{@html `<script type="application/ld+json">${JSON.stringify(article(metadata, '/refinery/'))}</script>`}
	{@html `<script type="application/ld+json">${JSON.stringify(refineryCode)}</script>`}
</svelte:head>

<!-- Outside the head: a component carries its own head tags up, and cannot stand inside the head. -->
<PreviewImage {...previews.refinery} />

<PageBand label={`Write-up · ${formatDate(metadata.date)}`} title={metadata.title} />

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Writeup />
	</div>
	<p class="label">
		<a class="link" href="/">← Home</a>
	</p>
</article>
