<script lang="ts">
	import Writeup, { metadata } from '../../content/plansmart.md';
	import Clip from '#lib/components/figures/Clip.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import { formatDate } from '#lib/piece.js';
	import { planRead } from '#lib/media.js';
	import { previews, site } from '#lib/site.js';
	import { article } from '#lib/structured.js';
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
	{@html `<script type="application/ld+json">${JSON.stringify(article(metadata, '/plansmart/'))}</script>`}
</svelte:head>

<!-- Outside the head: a component carries its own head tags up, and cannot stand inside the head. -->
<PreviewImage {...previews.plansmart} />

<PageBand label={`Write-up · ${formatDate(metadata.date)}`} title={metadata.title} />

<figure class="wrap writeup-opener mt-10 sm:mt-14">
	<Clip
		class="writeup-clip"
		sources={planRead}
		poster="/media/plans-read-by-a-lime-light-poster.webp"
	/>
	<!-- The clip itself is hidden from assistive technology, so this is the figure's only words
		there, and they are shown to nobody else. -->
	<figcaption class="sr-only">Illustration · a plan set being read, line by line</figcaption>
</figure>

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Writeup />
	</div>
	<p class="label">
		<a class="link inline-block py-3 -my-3" href="/">← Home</a>
	</p>
</article>
