<script lang="ts">
	import { onMount } from 'svelte';
	import { Denoise } from '#lib/motion/denoise.js';
	import { prefersReducedMotion } from '#lib/motion/env.js';

	// An image the way a diffusion model makes one: out of noise, in a pass. It resolves once when it
	// comes into view, the pointer clears the noise where it passes, and the button draws it again.
	// With reduced motion, or with no script, it is simply the picture.
	// The caption may be left off, where a parent gives the picture words of its own: then the stage
	// is all there is. The picture itself may change while the page is up, and a change of src (or
	// of the size it is drawn at) loads the new file, builds a new engine for it and runs the pass
	// once over it, beginning as soon as the picture is on screen.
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
		caption?: string;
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
	// Which load the engine is being built for, so that when src changes twice in quick succession
	// the slower of the two loads gives up rather than drawing over the newer picture.
	let ask = 0;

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
		return () => {
			seen.disconnect();
			cancelAnimationFrame(frame);
		};
	});

	// The first picture is loaded once the page is up, and each change of src, width or height after
	// that loads again: width and height are named beside src so the effect tracks all three together.
	$effect(() => {
		if (prefersReducedMotion()) return;
		void load(src, width, height);
	});

	async function load(source: string, w: number, h: number) {
		const mine = ++ask;
		// Whatever pass the last picture was still running is over; the next one begins whole.
		cancelAnimationFrame(frame);
		running = false;
		started = false;
		pointer = null;
		const picture = new Image();
		picture.src = source;
		try {
			await picture.decode();
		} catch {
			return;
		}
		if (mine !== ask || !canvas) return;
		const off = document.createElement('canvas');
		off.width = w;
		off.height = h;
		const reader = off.getContext('2d', { willReadFrequently: true });
		const writer = canvas.getContext('2d');
		if (!reader || !writer) return;
		reader.drawImage(picture, 0, 0);
		engine = new Denoise(writer, reader.getImageData(0, 0, w, h));
		shown = true;
		start();
	}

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

	// Given to the parent with the instance, so it can replay the pass over the current picture.
	export function redraw() {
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
	{#if caption}
		<figcaption class="prose">
			<p>{caption}</p>
			{#if shown}
				<p>
					<button class="link" onclick={redraw}>{again}</button>
				</p>
			{/if}
		</figcaption>
	{/if}
</figure>
