<script lang="ts">
	import Writeup, { metadata } from '../../content/plansmart.md';
	import Clip from '#lib/components/figures/Clip.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { formatDate } from '#lib/piece.js';
	import { site } from '#lib/site.js';
</script>

<svelte:head>
	<title>{metadata.title} · {site.name}</title>
	<meta name="description" content={metadata.description} />
	<meta property="og:title" content={metadata.title} />
	<meta property="og:description" content={metadata.description} />
</svelte:head>

<PageBand label={`Write-up · ${formatDate(metadata.date)}`} title={metadata.title} />

<figure class="wrap writeup-opener mt-10 sm:mt-14">
	<Clip
		class="writeup-clip"
		src="/media/plans-read-by-a-lime-light.mp4"
		poster="/media/plans-read-by-a-lime-light-poster.jpg"
	/>
	<figcaption class="label mt-3 text-(--muted)">
		Illustration · a plan set being read, line by line
	</figcaption>
</figure>

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Writeup />
	</div>
	<p class="label">
		<a class="link" href="/">← Home</a>
	</p>
</article>
