<script lang="ts">
	import { onMount } from 'svelte';
	import { staysStill } from '#lib/motion/env.js';
	import type { Take } from '#lib/media.js';

	// A clip that plays where it may and is a still where it may not: nothing moves for a visitor
	// who has asked for less movement, and nothing is fetched for one whose connection is slow or
	// paying by the byte. It carries no sound and says nothing the words beside it do not, so it is
	// hidden from assistive technology and takes no pointer. Which file it is taken from is the
	// browser's choice among its sources, in the order they are given (src/lib/media.ts).
	let {
		sources,
		poster,
		class: className
	}: { sources: Take; poster: string; class?: string } = $props();

	let video: HTMLVideoElement;
	// Still until the browser has been asked, which is the only place the answer exists.
	let still = $state(true);
	let inView = $state(false);

	onMount(() => {
		still = staysStill();
		const observer = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting;
			},
			{ threshold: 0.2 }
		);
		observer.observe(video);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (!video) return;
		if (still || !inView) video.pause();
		// A browser that will not play it is a browser that shows the poster, which is the point.
		else video.play().catch(() => undefined);
	});
</script>

<!--
	No captions track, because there is nothing to caption: no speech, no sound, and it is muted.
	What it shows is said in the words beside it, which is why it is hidden from assistive
	technology as well.
-->
<video
	bind:this={video}
	class="clip {className ?? ''}"
	{poster}
	muted
	loop
	playsinline
	preload="none"
	aria-hidden="true"
>
	{#each sources as source (source.src)}
		<source src={source.src} type={source.type} media={source.media} />
	{/each}
</video>
