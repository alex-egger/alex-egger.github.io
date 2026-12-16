<script lang="ts">
	import Hero from '#lib/components/sections/Hero.svelte';
	import Contact from '#lib/components/sections/Contact.svelte';
	import Experience from '#lib/components/sections/Experience.svelte';
	import Product from '#lib/components/sections/Product.svelte';
	import Skills from '#lib/components/sections/Skills.svelte';
	import Statement from '#lib/components/sections/Statement.svelte';
	import Stats from '#lib/components/sections/Stats.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import Work from '#lib/components/sections/Work.svelte';
	import Why from '#lib/components/sections/Why.svelte';
	import { previews, site } from '#lib/site.js';
	import { istariCode, lembasCode, refineryCode } from '#lib/structured.js';

	// The home page, in the order it is read: the claim over a film, the proof of it, the figures,
	// what goes wrong, the work, the record on a sheet of paper, and how to reach me. Each screen
	// before the sheet is one shot, with as few words over it as will say the thing. The sheet is a
	// cut on purpose: where the films stop and the record is read.
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta name="theme-color" content="#050506" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
	<!-- Svelte leaves a non-JavaScript script tag as raw text, so the tag has to go out whole. -->
	{@html `<script type="application/ld+json">${JSON.stringify(refineryCode)}</script>`}
	{@html `<script type="application/ld+json">${JSON.stringify(lembasCode)}</script>`}
	{@html `<script type="application/ld+json">${JSON.stringify(istariCode)}</script>`}
</svelte:head>

<!-- Outside the head: a component carries its own head tags up, and cannot stand inside the head. -->
<PreviewImage {...previews.home} />

<Hero />

<Product />

<Stats />

<Statement />

<div class="wrap-wide">
	<Work />
</div>

<!-- One band of the page turns over to a sheet. Nothing inside it knows. -->
<div class="paper" data-sheet>
	<div class="wrap">
		<Experience />
		<Skills />
		<Why />
	</div>
</div>

<Contact />

<!-- Which section is on the page, and how far down. The readout in src/lib/motion keeps it true. -->
<aside class="readout" data-readout="00 · Top" aria-hidden="true">
	<p class="label">00 · Top</p>
	<p class="label text-accent">000%</p>
</aside>
