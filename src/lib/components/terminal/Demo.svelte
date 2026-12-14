<script lang="ts">
	import { onMount } from 'svelte';
	import { staysStill } from '#lib/motion/env.js';
	import type { Take } from '#lib/media.js';
	import { watchPane } from '#lib/terminal/pane.js';

	// refinery on screen, as it was recorded: the take the repository ships, in the frame the replay
	// used. It plays where it may and is a still where it may not: nothing moves for a visitor who
	// has asked for less movement, and nothing large is fetched for one whose connection is slow or
	// paying by the byte. With no script the poster is what shows, which is why the page is built
	// with it.
	//
	// The take is a video rather than a GIF for three reasons: it is rendered at the size it is
	// shown at, where a GIF was rendered smaller and scaled up; it runs at 25 frames a second
	// rather than 10, so typing looks like typing; and it is streamed rather than downloaded whole
	// before it can move. Nothing is fetched until it is asked to play.
	//
	// On a phone it is another thing: the whole take, fitted to the column, with a button over it
	// that opens it in the full screen. The stylesheet says when that is; this says what it does.
	//
	// Which file the take is taken from is the browser's choice among the sources, in the order
	// they are given; src/lib/media.ts says what each one is for.
	let {
		sources,
		poster,
		alt,
		wide = false,
		class: className
	}: {
		sources: Take;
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
	// Set by a tap, which is an ask: until the full screen is left, the take plays whatever the page
	// would have decided for it.
	let asked = $state(false);

	// The full screen is behind, and the take is the page's to decide about again.
	function release() {
		asked = false;
		video.controls = false;
		video.setAttribute('playsinline', '');
	}

	onMount(() => {
		still = staysStill();
		const seen = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting;
			},
			{ threshold: 0.2 }
		);
		seen.observe(video);
		// Where the screen is a window on a pane wider than itself, this is what says so.
		const unwatch = watchPane(screen);
		const left = () => {
			if (!document.fullscreenElement) release();
		};
		// A browser that owns the full screen says when it is left. An iPhone has none for a page to
		// ask for, and its player says so itself.
		document.addEventListener('fullscreenchange', left);
		video.addEventListener('webkitendfullscreen', release);
		return () => {
			seen.disconnect();
			unwatch();
			document.removeEventListener('fullscreenchange', left);
			video.removeEventListener('webkitendfullscreen', release);
		};
	});

	$effect(() => {
		if (!video) return;
		if (!asked && (still || !inView)) video.pause();
		// A browser that will not play it is a browser that shows the poster, which is the point.
		else video.play().catch(() => undefined);
	});

	function open() {
		asked = true;
		video.controls = true;
		// A browser that owns the full screen is asked for it. An iPhone has none for a page to ask
		// for: there a take without "plays inline" takes the screen itself when it is played, which
		// the effect above goes on to do.
		if (document.fullscreenEnabled) video.requestFullscreen().catch(() => undefined);
		else video.removeAttribute('playsinline');
	}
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
							{poster}
							width="2158"
							height="972"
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
					</div>
					<!--
						The size of the screen on a phone, and not there at all from the small breakpoint
						up, where the screen scrolls instead.
					-->
					<button class="pane-open label" onclick={open}>
						<span>Tap for full screen ⤢</span>
					</button>
				</div>
			</div>
			<p class="pane-hint label" aria-hidden="true">Scroll the screen for the rest of it →</p>
		</div>
	</div>
	<figcaption class="sr-only">{alt}</figcaption>
</figure>
