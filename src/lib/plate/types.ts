// What a plate is made of, in the plate's own units. Nothing here touches the DOM, so the same
// geometry is drawn on the server and in the browser and the two never disagree.

/** A point on the plate. */
export type Point = { x: number; y: number };

/** One closed curve of a contour family. */
export type Contour = {
	/** The path, already rounded to a tenth of a unit. */
	d: string;
	/** Zero at the innermost ring, one at the outermost. */
	depth: number;
	/** A survey draws every fourth contour heavier than the rest. */
	index: boolean;
};

/** What a contour family needs to be drawn. */
export type ContourOptions = {
	/** How many rings. */
	count: number;
	/** How many points each ring is drawn with. */
	points: number;
	/** Where the subject of the plate stands. */
	centre: Point;
	/** The innermost radius, and the outermost. */
	inner: number;
	outer: number;
	/** The same seed always draws the same plate. */
	seed: number;
};

/** What a ruler along one edge of the plate needs to be drawn. */
export type RulerOptions = {
	/** How long the edge is. */
	size: number;
	/** The gap between ticks, and how many gaps make a long tick. */
	step: number;
	major: number;
	/** How far a short tick reaches, and how much further a long one does. */
	tick: number;
	majorTick: number;
};

/** One thing the sweep finds. */
export type Contact = {
	/** Where it stands. */
	x: number;
	y: number;
	/** The track it leaves along its own range, as a path. */
	d: string;
	/** How far around a turn the sweep reaches it, zero to one. */
	at: number;
	/** What it is called on the plate. */
	label: string;
	/** Where that name starts: a little way out from the mark, on the side away from the type. */
	tx: number;
	ty: number;
	/** Its range as the dial writes it, in whole tenths of a kilometre. */
	tenths: number;
};

/** What the contacts on a plate need to be placed. */
export type ContactOptions = {
	/** Where the sweep turns. */
	centre: Point;
};
