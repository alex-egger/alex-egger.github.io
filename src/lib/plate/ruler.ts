import type { RulerOptions } from './types.js';

/*
 * A ruler along one edge of the plate: a tick every `step`, a longer one every `major` steps.
 * It is a single path, since a tick is two numbers and sixty of them are still only a few
 * hundred bytes. Along `x` the ticks hang from the top edge; along `y` they reach in from the
 * right one.
 */
export function ruler(axis: 'x' | 'y', options: RulerOptions): string {
	const { size, step, major, tick, majorTick } = options;
	const marks: string[] = [];
	for (let at = 0; at <= size; at += step) {
		const reach = at % major === 0 ? majorTick : tick;
		marks.push(axis === 'x' ? `M${at} 0V${reach}` : `M${size} ${at}H${size - reach}`);
	}
	return marks.join('');
}
