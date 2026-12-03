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

<article class="wrap pb-16">
	<header class="border-b border-line py-10 sm:py-14">
		<p class="label text-muted">
			Note · <time datetime={data.note.date}>{formatDate(data.note.date)}</time>
		</p>
		<h1
			class="mt-3 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl"
		>
			{data.note.title}
		</h1>
	</header>
	<div class="prose py-10 sm:py-14">
		<Content />
	</div>
	<p class="label">
		<a class="link" href="/notes/">← All notes</a>
	</p>
</article>
