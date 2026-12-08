<script lang="ts">
	import { onMount } from 'svelte';
	import { Denoise } from '#lib/motion/denoise.js';
	import { prefersReducedMotion } from '#lib/motion/env.js';

	// An image the way a diffusion model makes one: out of noise, in a pass. It resolves once when it
	// comes into view, the pointer clears the noise where it passes, and the button draws it again.
	// With reduced motion, or with no script, it is simply the picture.
	let {
		src,
		alt,
		caption,
		again = 'Draw it again',
		width = 512,
		height = 512
	}: {
		src: string;
		alt: string;
		caption: string;
		again?: string;
		width?: number;
		height?: number;
	} = $props();

	// How long the pass takes, and the reach of the pointer.
	const PASS = 2200;
	const REACH = 90;

	let canvas: HTMLCanvasElement;
	// The canvas has the picture and has taken the image's place.
	let shown = $state(false);
	let pointer = $state<{ x: number; y: number; radius: number } | null>(null);

	let engine: Denoise | undefined;
	let frame = 0;
	let from = 0;
	let running = false;
	let visible = false;
	let started = false;

	onMount(() => {
		if (prefersReducedMotion()) return;
		const seen = new IntersectionObserver(
			(entries) => {
				visible = entries.some((entry) => entry.isIntersecting);
				start();
			},
			{ threshold: 0.6 }
		);
		seen.observe(canvas);
		const picture = new Image();
		picture.src = src;
		picture.decode().then(
			() => {
				const off = document.createElement('canvas');
				off.width = width;
				off.height = height;
				const reader = off.getContext('2d', { willReadFrequently: true });
				const writer = canvas.getContext('2d');
				if (!reader || !writer) return;
				reader.drawImage(picture, 0, 0);
				engine = new Denoise(writer, reader.getImageData(0, 0, width, height));
				shown = true;
				start();
			},
			() => {}
		);
		return () => {
			seen.disconnect();
			cancelAnimationFrame(frame);
		};
	});

	// The pass begins once, when the picture is on screen.
	function start() {
		if (started || !engine || !visible) return;
		started = true;
		draw();
	}

	function draw() {
		from = performance.now();
		run();
	}

	function run() {
		if (running || !engine) return;
		running = true;
		let frames = 0;
		const step = (now: number) => {
			running = false;
			if (!engine) return;
			const t = Math.min(1, (now - from) / PASS);
			// Out fast, then settling: the way the last of the noise goes.
			const progress = 1 - (1 - t) ** 3;
			if (frames++ % 3 === 0 && t < 1) engine.stir();
			engine.draw(progress, pointer);
			// Still moving: the pass is not over, or the pointer is in what noise is left.
			if (t < 1 || (pointer && progress < 1)) {
				running = true;
				frame = requestAnimationFrame(step);
			}
		};
		frame = requestAnimationFrame(step);
	}

	function move(event: PointerEvent) {
		if (!shown) return;
		const box = canvas.getBoundingClientRect();
		pointer = {
			x: ((event.clientX - box.left) / box.width) * width,
			y: ((event.clientY - box.top) / box.height) * height,
			radius: REACH
		};
		run();
	}

	function leave() {
		pointer = null;
	}

	function redraw() {
		draw();
	}
</script>

<figure class="denoise" data-in onpointermove={move} onpointerleave={leave}>
	<div class="denoise-stage" style="--aspect: {width} / {height}">
		<img {src} {width} {height} {alt} loading="lazy" decoding="async" hidden={shown} />
		<canvas
			bind:this={canvas}
			{width}
			{height}
			aria-label={alt}
			hidden={!shown}
			class="denoise-canvas"
		></canvas>
	</div>
	<figcaption class="prose">
		<p>{caption}</p>
		{#if shown}
			<p>
				<button class="link" onclick={redraw}>{again}</button>
			</p>
		{/if}
	</figcaption>
</figure>
