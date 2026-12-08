import { seeded } from './random.js';
import type { Contour, ContourOptions } from './types.js';

const TAU = Math.PI * 2;

// The outline's irregularity: a few low harmonics, each with its own size and phase. A low order
// bends the whole ring and a high one only ruffles it, so the higher ones are given less.
const ORDERS = [2, 3, 4, 5, 7];

/*
 * A family of nested closed curves, the way a survey draws a hill: every level is the same shape
 * a little larger, so no two ever cross. The radii grow geometrically, which keeps the rings
 * evenly spaced to the eye, and each ring's phase drifts a little from the one inside it, so
 * that they are not copies of one another. The drift is far smaller than the growth, which is
 * what keeps the family nested.
 */
export function contourFamily(options: ContourOptions): Contour[] {
	const { count, points, centre, inner, outer, seed } = options;
	const random = seeded(seed);
	const waves = ORDERS.map((order) => ({
		order,
		amp: (0.045 + random() * 0.06) / Math.sqrt(order / 2),
		phase: random() * TAU,
		drift: (random() - 0.5) * 0.9
	}));

	const rings: Contour[] = [];
	for (let level = 0; level < count; level += 1) {
		const depth = count === 1 ? 0 : level / (count - 1);
		const radius = inner * (outer / inner) ** depth;
		const ring: string[] = [];
		for (let step = 0; step < points; step += 1) {
			const angle = (step / points) * TAU;
			const swell = waves.reduce(
				(sum, wave) =>
					sum + wave.amp * Math.sin(wave.order * angle + wave.phase + wave.drift * depth),
				1
			);
			const r = radius * swell;
			const x = centre.x + r * Math.cos(angle);
			const y = centre.y + r * Math.sin(angle);
			ring.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		rings.push({
			d: `M${ring.join('L')}Z`,
			depth: Number(depth.toFixed(3)),
			index: level % 4 === 0
		});
	}
	return rings;
}
