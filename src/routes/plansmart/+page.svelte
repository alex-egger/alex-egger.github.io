<script lang="ts">
	import Writeup, { metadata } from '../../content/plansmart.md';
	import { formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';
</script>

<svelte:head>
	<title>{metadata.title} · {site.name}</title>
	<meta name="description" content={metadata.description} />
	<meta property="og:title" content={metadata.title} />
	<meta property="og:description" content={metadata.description} />
</svelte:head>

<article class="wrap pb-16">
	<header class="border-b border-line py-10 sm:py-14">
		<p class="label text-muted">
			Before · <time datetime={metadata.date}>{formatDate(metadata.date)}</time>
		</p>
		<h1
			class="mt-3 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl"
		>
			{metadata.title}
		</h1>
	</header>
	<div class="prose py-10 sm:py-14">
		<Writeup />
	</div>
	<p class="label">
		<a class="link" href="/">← Home</a>
		<span aria-hidden="true"> · </span>
		<a class="link" href="/notes/">More writing</a>
	</p>
</article>
