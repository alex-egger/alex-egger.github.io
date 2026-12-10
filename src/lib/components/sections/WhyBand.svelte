<script lang="ts">
	// A band of picture between two sections. It runs the width of the window and is masked at
	// the top and the bottom, so that it reads as a field on the page and never as a picture with
	// an edge, the way the figures stand over their clip. It is a still, so nothing moves for a
	// visitor who has asked for less movement, and it is not fetched until it is nearly on screen.
	let { src, alt }: { src: string; alt: string } = $props();
</script>

<figure class="why-band" data-in>
	<img {src} {alt} width="2400" height="800" loading="lazy" decoding="async" />
</figure>

<style>
	.why-band {
		margin: 0;
	}
	.why-band img {
		display: block;
		width: 100%;
		/* Tall enough to read on a phone, and never taller than the picture's own shape on a wide window. */
		height: clamp(11rem, 26vw, 26rem);
		object-fit: cover;
		/* The band is a window on a picture wider than itself, and it keeps the middle of the frame. */
		object-position: 50% 50%;
		opacity: 0.85;
		mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 80%, transparent 100%);
	}
</style>
