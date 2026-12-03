<script lang="ts">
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

<header class="band grain">
	<div class="wrap py-12 sm:py-20" data-in-children>
		<p class="label text-muted-dark">
			Note · <time datetime={data.note.date}>{formatDate(data.note.date)}</time>
		</p>
		<h1 class="display-md mt-4 max-w-4xl">{data.note.title}</h1>
	</div>
</header>
<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<Content />
	</div>
	<p class="label">
		<a class="link" href="/notes/">← All notes</a>
	</p>
</article>
