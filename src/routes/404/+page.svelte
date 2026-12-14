<script lang="ts">
	import NotFound from '#lib/components/error/NotFound.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import { previews, site } from '#lib/site.js';
</script>

<svelte:head>
	<title>404 · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<!-- Outside the head: a component carries its own head tags up, and cannot stand inside the head. -->
<PreviewImage {...previews.home} />

<NotFound />
