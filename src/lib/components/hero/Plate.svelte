<script lang="ts">
	import { contacts } from '#lib/plate/contacts.js';
	import { contourFamily } from '#lib/plate/contours.js';
	import { rangeKeyframes } from '#lib/plate/dial.js';
	import { ruler } from '#lib/plate/ruler.js';

	// The plate behind the hero: a survey drawn the way a survey draws a hill, and a sweep that
	// finds on it the three ways a run goes wrong, which are the three the paragraph beside the
	// plate names. It is a picture and not a statement, so it is hidden from assistive technology
	// and takes no pointer. Its geometry is built in src/lib/plate, so this file only draws it.
	const SIZE = 600;
	const CENTRE = { x: SIZE / 2, y: SIZE / 2 };
	const EDGE = { size: SIZE, step: 10, major: 50, tick: 5, majorTick: 11 };
	const rings = contourFamily({
		count: 13,
		points: 48,
		centre: CENTRE,
		inner: 22,
		outer: 268,
		seed: 20261208
	});
	// What the sweep finds, kept to the part of the plate the mask leaves standing: the top and
	// the right. Bearings run clockwise from north, and the sweep takes 26 seconds a turn, so
	// the three are found in the first six seconds of every turn, in the order they are named.
	const found = contacts({ centre: CENTRE });
	// What the dial says the range is, which changes as the sweep finds them. A keyframe's
	// stops cannot be read off a variable, so they are worked out from the contacts and have to
	// go out as a stylesheet of their own.
	const range = `<style>${rangeKeyframes(found)}</style>`;
</script>

<svelte:head>
	<!-- Svelte leaves a non-JavaScript style tag as raw text, so the tag has to go out whole. -->
	{@html range}
</svelte:head>

<div class="plate" aria-hidden="true">
	<svg viewBox="0 0 {SIZE} {SIZE}">
		<g class="rings">
			{#each rings as ring, i (i)}
				<path d={ring.d} class:index={ring.index} style="--depth: {ring.depth}" />
			{/each}
		</g>
		<path class="cross" d="M{CENTRE.x} 0V{SIZE}M0 {CENTRE.y}H{SIZE}" />
		<path class="ticks" d="{ruler('x', EDGE)}{ruler('y', EDGE)}" />
		<circle class="fix-ring" cx={CENTRE.x} cy={CENTRE.y} r="10" />
		<circle class="fix" cx={CENTRE.x} cy={CENTRE.y} r="2.5" />
		<g class="contacts">
			{#each found as contact (contact.label)}
				<path class="trace" d={contact.d} style="--at: {contact.at}" />
				<circle class="echo" cx={contact.x} cy={contact.y} r="3" style="--at: {contact.at}" />
				<circle class="contact" cx={contact.x} cy={contact.y} r="2.2" style="--at: {contact.at}" />
				<text class="name" x={contact.tx} y={contact.ty} style="--at: {contact.at}">
					{contact.label}
				</text>
			{/each}
		</g>
	</svg>
	<div class="sweep"></div>
	<p class="dial">
		<span>BRG <span class="bearing"></span>°</span>
		<span>RNG <span class="range"></span></span>
	</p>
</div>
