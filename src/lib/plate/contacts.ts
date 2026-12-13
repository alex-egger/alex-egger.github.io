import type { Contact, ContactOptions } from './types.js';

const TAU = Math.PI * 2;
const DEG = TAU / 360;

/** How wide the track a contact leaves is, either side of its bearing. */
const TRACK = 7;
/** How far a name's first letter stands from its mark. */
const OFF = 9;
/** A name is set a little above its mark's centre, by the distance from a baseline to the middle of its capitals. */
const LIFT = 3.2;
/** How many plate units the dial counts as a tenth of a kilometre. */
const TENTH = 10;

/*
 * The three things the sweep finds: the three ways a run goes wrong, named as the paragraph
 * beside the plate names them. They are placed by hand rather than jittered. Each has words
 * beside it, running on to the right, that have to end before the ruler on the plate's right
 * edge, stand clear of the headline at every width the names are drawn at, and not run into
 * each other; and they are found in the order the sentence lists them.
 *
 * Each stands at a bearing and a range, and the sweep reaches it at the fraction of a turn its
 * bearing is: the plate's sweep starts at north and turns clockwise, so a contact's `at` is only
 * its bearing written as a fraction.
 */
const PLACED = [
	{ label: 'MODEL WON’T STOP', bearing: 22, range: 208 },
	{ label: 'JOB HANGS', bearing: 46, range: 166 },
	{ label: 'PAGE COSTS A DOLLAR', bearing: 74, range: 150 }
];

/** What the sweep finds on the plate. */
export function contacts(options: ContactOptions): Contact[] {
	const { centre } = options;

	return PLACED.map(({ label, bearing, range }) => {
		const angle = bearing * DEG;
		const x = centre.x + range * Math.sin(angle);
		const y = centre.y - range * Math.cos(angle);

		// The track: a short arc along the contact's own range, centred on its bearing.
		const half = TRACK * DEG;
		const x1 = centre.x + range * Math.sin(angle - half);
		const y1 = centre.y - range * Math.cos(angle - half);
		const x2 = centre.x + range * Math.sin(angle + half);
		const y2 = centre.y - range * Math.cos(angle + half);

		return {
			x: Number(x.toFixed(1)),
			y: Number(y.toFixed(1)),
			d: `M${x1.toFixed(1)} ${y1.toFixed(1)}A${range.toFixed(1)} ${range.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`,
			at: Number((bearing / 360).toFixed(4)),
			label,
			tx: Number((x + OFF).toFixed(1)),
			ty: Number((y + LIFT).toFixed(1)),
			tenths: Math.round(range / TENTH)
		};
	});
}
