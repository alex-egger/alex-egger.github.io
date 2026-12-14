<script lang="ts">
	// A band of picture between two sections. It runs the width of the window and is masked at
	// the top and the bottom, so that it reads as a field on the page and never as a picture with
	// an edge, the way the figures stand over their clip. It is a still, so nothing moves for a
	// visitor who has asked for less movement, and it is not fetched until it is nearly on screen.
	// It is the widest picture on the site and runs the whole width of the window, so it is given
	// in more than one size and the browser fetches the one the screen can show.
	let { src, srcset, sizes, alt }: { src: string; srcset?: string; sizes?: string; alt: string } =
		$props();
</script>

<figure class="why-band" data-in>
	<img {src} {srcset} {sizes} {alt} width="2400" height="800" loading="lazy" decoding="async" />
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
		/*
		 * Dimmed rather than made translucent. At 85% opacity the page's own frame rules, which
		 * stand at the edge of the text column behind everything, read through the picture as a
		 * hairline down it. Brightness dims it by the same amount and leaves it opaque, so the
		 * frame stays behind the band where it belongs.
		 */
		filter: brightness(0.85);
		mask-image: linear-gradient(180deg, transparent 0%, #000 14%, #000 80%, transparent 100%);
	}
</style>
