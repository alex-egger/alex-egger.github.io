<script lang="ts">
	// The TUI on film. motion.js sets the source once the page has loaded and plays the clip only
	// while it is on screen; until then, and without JavaScript, the poster stands in.
	let {
		src,
		poster,
		alt,
		caption,
		note,
		class: className
	}: {
		src: string;
		poster: string;
		alt: string;
		caption: string;
		note: string;
		class?: string;
	} = $props();
</script>

<figure class="terminal {className}" data-in>
	<div class="screen-col">
		<div class="bezel">
			<div class="screen">
				<video
					muted
					loop
					playsinline
					preload="none"
					{poster}
					width="1100"
					height="720"
					aria-label={alt}
					data-src={src}
				></video>
			</div>
		</div>
	</div>
	<figcaption
		class="screen-col label mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-muted-dark"
	>
		<span>{caption}</span>
		<span>{note}</span>
	</figcaption>
</figure>
