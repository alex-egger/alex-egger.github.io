<script lang="ts">
	import { page } from '$app/state';
	import NotFound from '#lib/components/error/NotFound.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import { previews, site } from '#lib/site.js';
</script>

<svelte:head>
	<title>{page.status} · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PreviewImage {...previews.home} />

{#if page.status === 404}
	<NotFound />
{:else}
	<PageBand label={String(page.status)} title="Something went wrong.">
		<p class="mt-5 max-w-xl text-lg leading-relaxed text-muted-dark">
			{page.error?.message ?? 'The page could not be built.'}
		</p>
		<p class="label mt-8">
			<a class="link" href="/">← Home</a>
		</p>
	</PageBand>
{/if}
