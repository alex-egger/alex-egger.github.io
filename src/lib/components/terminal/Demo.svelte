<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion, savesData } from '#lib/motion/env.js';
	import { watchPane } from '#lib/terminal/pane.js';

	// refinery on screen, as it was recorded: the take the repository ships, in the frame the replay
	// used. A GIF plays where it may and is a still where it may not: nothing moves for a visitor
	// who has asked for less movement, and nothing large is fetched for one whose connection is
	// paying by the byte. With no script the still is what shows, which is why the page is built
	// with it.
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
	// Still until the browser has been asked, which is the only place the answer exists.
	let still = $state(true);

	onMount(() => {
		still = prefersReducedMotion() || savesData();
		// On a phone the screen is a window on a pane wider than itself; this is what says so.
		return watchPane(screen);
	});
</script>

<figure class="terminal {className ?? ''}" class:terminal-wide={wide} data-in>
	<div class="screen-col" style="--aspect: 1100 / 496">
		<div class="stage">
			<div class="bezel">
				<div class="screen" bind:this={screen}>
					<div class="pane">
						<img
							class="demo"
							src={still ? poster : src}
							width="1100"
							height="496"
							{alt}
							loading={wide ? 'eager' : 'lazy'}
							decoding="async"
							fetchpriority={wide ? 'high' : 'auto'}
						/>
					</div>
				</div>
			</div>
			<p class="pane-hint label" aria-hidden="true">Scroll the screen for the rest of it →</p>
		</div>
	</div>
</figure>
