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

<header class="band grain">
	<div class="wrap py-12 sm:py-20" data-in-children>
		<p class="label text-muted-dark">
			Before · <time datetime={metadata.date}>{formatDate(metadata.date)}</time>
		</p>
		<h1 class="display-md mt-4 max-w-4xl">{metadata.title}</h1>
	</div>
</header>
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
