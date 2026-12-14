<script lang="ts">
	import Hero from '#lib/components/hero/Hero.svelte';
	import Experience from '#lib/components/sections/Experience.svelte';
	import More from '#lib/components/sections/More.svelte';
	import Contact from '#lib/components/sections/Contact.svelte';
	import Skills from '#lib/components/sections/Skills.svelte';
	import Stats from '#lib/components/sections/Stats.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import Row from '#lib/components/ui/Row.svelte';
	import Work from '#lib/components/sections/Work.svelte';
	import Why from '#lib/components/sections/Why.svelte';
	import WhyBand from '#lib/components/sections/WhyBand.svelte';
	import { previews, site } from '#lib/site.js';
	import { istariCode, lembasCode, refineryCode } from '#lib/structured.js';

	// The home page, in the order it is read: what I do and the facts a reader scans for, the
	// terminal and the figures as proof, the record, the work, why, and how to reach me. Each
	// section is a component of its own under src/lib/components.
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

<Stats />

<!-- One band of the page turns over to a picture. Nothing inside it knows. -->
<WhyBand
	src="/media/why-band-workstation.webp"
	srcset="/media/why-band-workstation-960.webp 960w, /media/why-band-workstation-1280.webp 1280w, /media/why-band-workstation.webp 2400w"
	sizes="100vw"
	alt="A generated picture of a workstation at night: a mechanical keyboard, a small machine tower with one lime-green status light, a coiled cable and an open notebook on a dark desk, with the rest of the room in shadow."
/>

<div class="wrap">
	<Experience />
</div>

<!-- One band of the page turns over to a sheet. Nothing inside it knows. -->
<div class="paper" data-sheet>
	<div class="wrap">
		<Row label="Selected work" index="02" roomy>
			<Work />
		</Row>
	</div>
</div>

<div class="wrap">
	<More />
</div>

<div class="wrap">
	<Why />
</div>

<div class="wrap pb-16 sm:pb-24">
	<Skills />
	<Contact />
</div>

<!-- Which section is on the page, and how far down. The readout in src/lib/motion keeps it true. -->
<aside class="readout" data-readout="00 · Top" aria-hidden="true">
	<p class="label">00 · Top</p>
	<p class="label text-accent">000%</p>
</aside>
