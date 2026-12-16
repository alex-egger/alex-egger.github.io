<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { staysStill } from '#lib/motion/env.js';
	import type { Take } from '#lib/media.js';

	// A film that fills the surface behind what stands on it, where Clip is a figure in the column.
	// It is built as its poster, which the stylesheet paints under it, so the screen is a picture
	// before anything is fetched and stays one without script; the film is brought up over the
	// poster once it has played its first frame, and from then on the frame stays, paused or not. It
	// plays where it may and is the still where it may not: nothing moves for a visitor who has asked
	// for less movement, and nothing is fetched for one whose connection is slow or paying by the
	// byte. Off screen it pauses. It carries no sound and says nothing the words on top of it do
	// not, so it is hidden from assistive technology and takes no pointer. Which file it is taken
	// from is the browser's choice among its sources, in the order they are given (src/lib/media.ts).
	//
	// Two posters, because there are two framings: the wide one, and the tall crop a phone is given.
	// A video has one poster attribute and no way to choose by screen, so the stylesheet does the
	// choosing.
	let {
		sources,
		poster,
		posterTall,
		class: className,
		held = false,
		live = $bindable(false),
		playing = $bindable(false),
		ontime
	}: {
		sources: Take;
		poster: string;
		posterTall: string;
		class?: string;
		/** Held still by the visitor, which outranks where the page is scrolled to. */
		held?: boolean;
		/** Whether the film may play here at all, for whatever stands on top of it to know. */
		live?: boolean;
		/** Whether it is playing now. */
		playing?: boolean;
		/** Told where the film is, once a frame, while it plays. */
		ontime?: (seconds: number) => void;
	} = $props();

	let video: HTMLVideoElement;
	// Still until the browser has been asked, which is the only place the answer exists.
	let still = $state(true);
	let inView = $state(false);
	// Whether the film has shown a frame here. Whether it is showing them now is the bound `playing`.
	let shown = $state(false);

	onMount(() => {
		still = staysStill();
		live = !still;
		const seen = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting;
			},
			{ threshold: 0.05 }
		);
		seen.observe(video);
		return () => seen.disconnect();
	});

	$effect(() => {
		if (!video) return;
		if (still || held || !inView) video.pause();
		// A browser that will not play it is a browser that shows the poster, which is the point.
		else video.play().catch(() => undefined);
	});

	/*
	 * Where the film is, told once a frame while it plays, for whatever stands on it that moves
	 * with it. Not through the video's own timeupdate, which comes four times a second at best: the
	 * title card steps aside on the frame it was told to, not a quarter second late.
	 */
	$effect(() => {
		if (!video || !playing) return;
		const tell = untrack(() => ontime);
		if (!tell) return;
		let frame = requestAnimationFrame(function tick() {
			tell(video.currentTime);
			frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<div
	class="film {className ?? ''}"
	class:film-live={shown}
	style="--poster: url({poster}); --poster-tall: url({posterTall})"
>
	<!--
		No captions track, because there is nothing to caption: no speech, no sound, and it is muted.
		What it shows is said in the words over it, which is why it is hidden from assistive
		technology as well.
	-->
	<video
		bind:this={video}
		muted
		loop
		playsinline
		preload="none"
		aria-hidden="true"
		onplaying={() => {
			shown = true;
			playing = true;
		}}
		onpause={() => (playing = false)}
	>
		{#each sources as source (source.src)}
			<source src={source.src} type={source.type} media={source.media} />
		{/each}
	</video>
</div>
