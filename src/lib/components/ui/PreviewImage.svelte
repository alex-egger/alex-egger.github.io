<script lang="ts">
	// The picture a link preview shows for this page, and what is in it. Each page says its own, so
	// that a preview of the résumé is not a picture of refinery's terminal. A page puts it in its
	// markup and not inside its own head block: the tags are carried up from here, and a component
	// cannot stand in the head itself.
	let { image, alt }: { image: string; alt: string } = $props();
</script>

<svelte:head>
	<meta property="og:image" content={image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:image" content={image} />
</svelte:head>
