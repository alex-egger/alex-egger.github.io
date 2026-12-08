<script lang="ts">
	import { contourFamily } from '#lib/plate/contours.js';
	import { ruler } from '#lib/plate/ruler.js';

	// The plate behind the hero: a survey of nothing in particular, drawn the way a survey draws
	// a hill. It is a picture and not a statement, so it is hidden from assistive technology and
	// takes no pointer. Its geometry is built in src/lib/plate, so this file only draws it.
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
</script>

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
	</svg>
	<div class="sweep"></div>
</div>
