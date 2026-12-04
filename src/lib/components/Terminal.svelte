<script lang="ts">
	// The TUI on film, or in a still, in one frame either way: four corner marks in the accent, a
	// lit screen, and a caption. motion.js gives a clip its source once the page has loaded (the one
	// at the top of the page) or as it comes near (the rest), and plays it only while it is on
	// screen; until then, and without JavaScript, the poster stands in.
	let {
		src,
		poster,
		alt,
		caption,
		note,
		width = 1100,
		height = 496,
		still = false,
		wide = false,
		class: className
	}: {
		src: string;
		poster?: string;
		alt: string;
		caption: string;
		note: string;
		width?: number;
		height?: number;
		still?: boolean;
		wide?: boolean;
		class?: string;
	} = $props();
</script>

<figure
	class="terminal {className ?? ''}"
	class:terminal-wide={wide}
	class:terminal-still={still}
	data-in
>
	<div class="screen-col" style="--aspect: {width} / {height}">
		<div class="bezel">
			<div class="screen">
				{#if still}
					<img {src} {width} {height} {alt} loading="lazy" decoding="async" />
				{:else}
					<video
						muted
						loop
						playsinline
						preload="none"
						{poster}
						{width}
						{height}
						aria-label={alt}
						data-src={src}
						data-eager={wide || undefined}
					></video>
				{/if}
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
