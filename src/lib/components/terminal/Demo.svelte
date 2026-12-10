<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion, savesData } from '#lib/motion/env.js';
	import { watchPane } from '#lib/terminal/pane.js';

	// refinery on screen, as it was recorded: the take the repository ships, in the frame the replay
	// used. It plays where it may and is a still where it may not: nothing moves for a visitor who
	// has asked for less movement, and nothing large is fetched for one whose connection is paying
	// by the byte. With no script the poster is what shows, which is why the page is built with it.
	//
	// The take is a video rather than a GIF for three reasons: it is rendered at the size it is
	// shown at, where a GIF was rendered smaller and scaled up; it runs at 25 frames a second
	// rather than 10, so typing looks like typing; and it is streamed rather than downloaded whole
	// before it can move. Nothing is fetched until it is asked to play.
	let {
		src,
		poster,
		alt,
		wide = false,
		class: className
	}: {
		src: string;
		poster: string;
		alt: string;
		wide?: boolean;
		class?: string;
	} = $props();

	let screen: HTMLDivElement;
	let video: HTMLVideoElement;
	// Still until the browser has been asked, which is the only place the answer exists.
	let still = $state(true);
	let inView = $state(false);

	onMount(() => {
		still = prefersReducedMotion() || savesData();
		const seen = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting;
			},
			{ threshold: 0.2 }
		);
		seen.observe(video);
		// On a phone the screen is a window on a pane wider than itself; this is what says so.
		const unwatch = watchPane(screen);
		return () => {
			seen.disconnect();
			unwatch();
		};
	});

	$effect(() => {
		if (!video) return;
		if (still || !inView) video.pause();
		// A browser that will not play it is a browser that shows the poster, which is the point.
		else video.play().catch(() => undefined);
	});
</script>

<figure class="terminal {className ?? ''}" class:terminal-wide={wide} data-in>
	<div class="screen-col" style="--aspect: 2158 / 972">
		<div class="stage">
			<div class="bezel">
				<div class="screen" bind:this={screen}>
					<div class="pane">
						<!--
							No captions track, because there is nothing to caption: the take carries no
							sound at all. What it shows is said in the words beside it and in the
							description under the figure, which is why the video itself is hidden from
							assistive technology.
						-->
						<video
							bind:this={video}
							class="demo"
							{src}
							{poster}
							width="2158"
							height="972"
							muted
							loop
							playsinline
							preload="none"
							aria-hidden="true"
						></video>
					</div>
				</div>
			</div>
			<p class="pane-hint label" aria-hidden="true">Scroll the screen for the rest of it →</p>
		</div>
	</div>
	<figcaption class="sr-only">{alt}</figcaption>
</figure>
