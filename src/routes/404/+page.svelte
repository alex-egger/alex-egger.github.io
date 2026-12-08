<script lang="ts">
	import NotFound from '#lib/components/error/NotFound.svelte';
	import { site } from '#lib/site.js';
</script>

<svelte:head>
	<title>404 · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<NotFound />
