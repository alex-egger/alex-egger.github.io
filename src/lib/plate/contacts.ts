import { seeded } from './random.js';
import type { Contact, ContactOptions } from './types.js';

const TAU = Math.PI * 2;
const DEG = TAU / 360;

/** How wide the track a contact leaves is, either side of its bearing. */
const TRACK = 7;

/*
 * A few things for the sweep to find. Each stands at a bearing and a range, and the sweep reaches
 * it at the fraction of a turn its bearing is: the plate's sweep starts at north and turns
 * clockwise, so a contact's `at` is only its bearing written as a fraction. Bearings are spread
 * evenly and jittered a little, so no two turns look alike and none of them bunch.
 */
export function contacts(options: ContactOptions): Contact[] {
	const { count, centre, inner, outer, from, to, seed } = options;
	const random = seeded(seed);
	const found: Contact[] = [];

	for (let index = 0; index < count; index += 1) {
		const share = count === 1 ? 0.5 : index / (count - 1);
		const jitter = (random() - 0.5) * ((to - from) / count);
		const bearing = from + (to - from) * share + jitter;
		const range = inner + (outer - inner) * random();
		const angle = bearing * DEG;

		const x = centre.x + range * Math.sin(angle);
		const y = centre.y - range * Math.cos(angle);

		// The track: a short arc along the contact's own range, centred on its bearing.
		const half = TRACK * DEG;
		const x1 = centre.x + range * Math.sin(angle - half);
		const y1 = centre.y - range * Math.cos(angle - half);
		const x2 = centre.x + range * Math.sin(angle + half);
		const y2 = centre.y - range * Math.cos(angle + half);

		found.push({
			x: Number(x.toFixed(1)),
			y: Number(y.toFixed(1)),
			d: `M${x1.toFixed(1)} ${y1.toFixed(1)}A${range.toFixed(1)} ${range.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`,
			at: Number(((((bearing / 360) % 1) + 1) % 1).toFixed(4))
		});
	}

	return found;
}
