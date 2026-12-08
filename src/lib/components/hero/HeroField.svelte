<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from '#lib/motion/env.js';
	import Plate from './Plate.svelte';

	// The light behind the hero. Four layers, none of which the page needs to be read: a survey
	// plate in the corner, a warm wash and a cool one that drift slowly, and a spot of light that
	// follows a real pointer. The drift and the parallax are the browser's own work, tied to the
	// scroll where it can be; the spot is moved with a transform, so nothing is repainted while it
	// travels.
	//
	// The field takes no props. It listens on the element it is placed in, so that wherever it is
	// put it follows that element's pointer and knows that element's box.
	let root: HTMLDivElement;
	let spot: HTMLDivElement;

	onMount(() => {
		if (prefersReducedMotion()) return;
		const host = root.parentElement;
		if (!host) return;
		// Only a fine pointer moves the light. A touch screen has no hover, and a finger would
		// leave the light wherever the last tap happened to land.
		if (!matchMedia('(pointer: fine)').matches) return;

		let queued = 0;
		let x = 0;
		let y = 0;
		let lit = false;
		const place = () => {
			queued = 0;
			spot.style.translate = `${x}px ${y}px`;
			if (!lit) {
				lit = true;
				spot.classList.add('lit');
			}
		};
		const move = (event: PointerEvent) => {
			const box = host.getBoundingClientRect();
			x = event.clientX - box.left;
			y = event.clientY - box.top;
			if (!queued) queued = requestAnimationFrame(place);
		};
		const leave = () => {
			lit = false;
			spot.classList.remove('lit');
		};

		host.addEventListener('pointermove', move, { passive: true });
		host.addEventListener('pointerleave', leave, { passive: true });
		return () => {
			host.removeEventListener('pointermove', move);
			host.removeEventListener('pointerleave', leave);
			cancelAnimationFrame(queued);
		};
	});
</script>

<div class="hero-field" aria-hidden="true" bind:this={root}>
	<Plate />
	<div class="wash wash-warm"></div>
	<div class="wash wash-cool"></div>
	<div class="spot" bind:this={spot}></div>
</div>

<style>
	/*
	 * The field sits behind everything in the hero and reaches a little past its foot, so that
	 * the light does not stop at a hard edge where the terminal begins. A mask takes it out at
	 * the top and the bottom instead.
	 */
	.hero-field {
		position: absolute;
		inset: 0 0 -22% 0;
		z-index: -1;
		overflow: hidden;
		pointer-events: none;
		mask-image: linear-gradient(180deg, #000 0%, #000 62%, transparent 100%);
	}

	/* Two soft lights. They are gradients, not blurred shapes, so nothing is filtered per frame. */
	.wash {
		position: absolute;
		border-radius: 50%;
		will-change: transform;
	}
	.wash-warm {
		top: -18%;
		left: -12%;
		width: 62rem;
		height: 62rem;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-accent) 11%, transparent),
			transparent
		);
		animation: drift-warm 34s var(--ease-in-out) infinite alternate;
	}
	.wash-cool {
		top: -6%;
		right: -18%;
		width: 54rem;
		height: 54rem;
		background: radial-gradient(closest-side, rgb(255 255 255 / 0.1), transparent);
		animation: drift-cool 41s var(--ease-in-out) infinite alternate;
	}
	@keyframes drift-warm {
		to {
			transform: translate3d(9%, 7%, 0) scale(1.12);
		}
	}
	@keyframes drift-cool {
		to {
			transform: translate3d(-8%, 10%, 0) scale(1.08);
		}
	}

	/*
	 * The spot of light under the pointer. It is a fixed size and is moved with a transform, so
	 * following the pointer costs a composite and never a repaint. It is not lit until the pointer
	 * first arrives, so a page that is only read never shows it.
	 */
	.spot {
		position: absolute;
		top: 0;
		left: 0;
		width: 34rem;
		height: 34rem;
		margin: -17rem 0 0 -17rem;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			color-mix(in oklab, var(--color-accent) 7%, transparent),
			transparent
		);
		opacity: 0;
		transition: opacity 0.6s var(--ease-out);
		will-change: translate, opacity;
	}
	/* The class is added from the script, so it is not one Svelte can see being set. */
	.spot:global(.lit) {
		opacity: 1;
	}

	/*
	 * Where the browser can tie an animation to the scroll, the whole field is carried down the
	 * page more slowly than the words are, and dims as it goes: the light stays behind, and the
	 * page moves on out of it.
	 */
	@supports (animation-timeline: scroll()) {
		.hero-field {
			animation: recede linear both;
			animation-timeline: scroll(root);
			animation-range: 0 110vh;
		}
	}
	@keyframes recede {
		to {
			transform: translate3d(0, 16%, 0);
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wash,
		.hero-field {
			animation: none;
		}
		.spot {
			display: none;
		}
	}
</style>
