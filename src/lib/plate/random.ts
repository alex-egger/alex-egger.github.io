/*
 * A small seeded generator, so that a plate drawn on the server and one drawn in the browser are
 * the same plate. mulberry32: thirty-two bits of state, and a spread that is more than good
 * enough for a drawing.
 */
export function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
