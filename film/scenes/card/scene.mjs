// The card scene, moved from /home/seneca/Videos/site-film/tools/overlay/card.mjs:
// a full-frame terminal card on the site's ink with its faint grain, where lines
// appear at given times, typed character by character when asked. The node side
// validates the lines file the way card.mjs did, and the page side draws what
// card.mjs's page drew. The old tool took --seconds and --font as flags; here the
// cue file may be the same JSON array card.mjs took, or an object
// { "lines": [...], "seconds": 2.6, "font": 26 } that sets them.
//
//   npm run film -- part card film/cues/card/card-1.lines.json --still 1.0 card-1.png

export const name = 'card';
export const mode = 'frames';

class LineError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// card.mjs's own defaults, kept as the scene's: 2.6 s of card, type at 26 px on
// the 1080 design grid.
const DEFAULT_SECONDS = 2.6;
const DEFAULT_FONT = 26;

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	let linesSource;
	let seconds = DEFAULT_SECONDS;
	let font = DEFAULT_FONT;

	if (Array.isArray(scenario)) {
		linesSource = scenario;
	} else if (typeof scenario === 'object' && scenario !== null && !Array.isArray(scenario)) {
		const KEYS = ['lines', 'seconds', 'font'];
		const extra = Object.keys(scenario).filter((k) => !KEYS.includes(k));
		if (extra.length) {
			throw new LineError(
				`${cue}: unknown key${extra.length > 1 ? 's' : ''} ${extra.map((k) => `"${k}"`).join(', ')}` +
					`; allowed keys are ${KEYS.map((k) => `"${k}"`).join(', ')}`
			);
		}
		if (!Array.isArray(scenario.lines))
			throw new LineError(`${cue}: an object cue must carry "lines" as an array`);
		linesSource = scenario.lines;
		if (scenario.seconds !== undefined) {
			if (!isNum(scenario.seconds) || scenario.seconds <= 0) {
				throw new LineError(
					`${cue}: "seconds" must be a positive number, got ${JSON.stringify(scenario.seconds)}`
				);
			}
			seconds = scenario.seconds;
		}
		if (scenario.font !== undefined) {
			if (!isNum(scenario.font) || scenario.font < 8 || scenario.font > 200) {
				throw new LineError(
					`${cue}: "font" must be a size in pixels, got ${JSON.stringify(scenario.font)}`
				);
			}
			font = scenario.font;
		}
	} else {
		throw new LineError(`${cue}: expected a JSON array of lines`);
	}

	const notes = [];
	const lines = linesSource.map((item, i) => {
		if (typeof item !== 'object' || item === null || Array.isArray(item)) {
			throw new LineError(`line ${i}: expected an object, got ${JSON.stringify(item)}`);
		}
		const { at, text, prompt, type, dim, lime } = item;
		if (!isNum(at) || at < 0)
			throw new LineError(
				`line ${i}: "at" must be a number of seconds, got ${JSON.stringify(item.at)}`
			);
		if (typeof text !== 'string') throw new LineError(`line ${i}: "text" must be a string`);
		for (const flag of ['prompt', 'type', 'dim', 'lime']) {
			const v = item[flag];
			if (v !== undefined && typeof v !== 'boolean')
				throw new LineError(`line ${i}: "${flag}" must be true or false`);
		}
		if (at >= seconds)
			notes.push(`line ${i}: "at" ${at}s is after the clip ends (${seconds}s); it will not appear`);
		return { at, text, prompt: !!prompt, type: !!type, dim: !!dim, lime: !!lime };
	});
	return { lines, seconds, font, notes };
}

// Every frame of a card carries the card, so there is nothing to skip.
export function frames() {
	return null;
}
