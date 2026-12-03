<script lang="ts">
	import { page } from '$app/state';
	import { site } from '#lib/site.js';
	import NotFound from '#lib/components/NotFound.svelte';
</script>

<svelte:head>
	<title>{page.status} · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if page.status === 404}
	<NotFound />
{:else}
	<section class="wrap py-16 sm:py-24">
		<p class="label text-muted">{page.status}</p>
		<h1 class="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Something went wrong.</h1>
		<p class="mt-4 max-w-xl text-lg text-muted">
			{page.error?.message ?? 'The page could not be built.'}
		</p>
		<p class="label mt-8">
			<a class="link" href="/">← Home</a>
		</p>
	</section>
{/if}
