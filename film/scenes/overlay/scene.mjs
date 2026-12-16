// The overlay scene, moved from /home/seneca/Videos/site-film/tools/overlay/overlay.mjs:
// thin lime corner brackets that lock onto a box, a mono label above the box, and
// an ask (`run? [y/N] y` typed, then a result line), over footage that is 1920 by
// 1080 at 24 frames a second. The cue file is the list overlay.mjs took:
//
//     [{ "from": 0.3, "to": 3.7, "box": [0.27, 0.19, 0.50, 0.67],
//        "label": "sense · vessel · track a01",
//        "ask": { "at": 1.0, "answer": "y", "result": "lowering" } }]
//
// `box` is x, y, width and height as fractions of the frame; `ask` is optional;
// an empty label draws the corners alone. Validation is overlay.mjs's, message
// for message, and frames(plan, ctx) is its planFrames: with --keep only the
// frames a cue is on (plus its exit fade) are re-rendered.
//
// One thing overlay.mjs did not have: a box that moves. `box` may instead be
// two or more keyframes, [t, x, y, w, h] with t in seconds of the clip, and the
// bracket travels between them in a straight line, holding the first box until
// its time and the last one after. It is for a vehicle that crosses the frame,
// as a formation of drones does. A fixed box draws exactly what overlay.mjs drew.
//
//   npm run film -- part overlay film/cues/overlay/01-ship.cues.json \
//     --shot /home/seneca/Videos/site-film/reel/clip-1/shots/01-ship.mp4 --out ship.mp4

export const name = 'overlay';
export const mode = 'overlay';

class CueError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string';

function checkBox(box, i) {
	const bad = () =>
		new CueError(
			`cue ${i}: "box" must be four numbers (x, y, w, h as fractions of the frame), got ${JSON.stringify(box)}`
		);
	if (!Array.isArray(box) || box.length !== 4 || !box.every(isNum)) throw bad();
	const [x, y, w, h] = box;
	if (x < 0 || x > 1 || y < 0 || y > 1)
		throw new CueError(`cue ${i}: box x/y must be fractions in [0, 1]`);
	if (w <= 0 || w > 1 || h <= 0 || h > 1)
		throw new CueError(`cue ${i}: box w/h must be fractions in (0, 1]`);
}

// A box that moves: two or more [t, x, y, w, h] keyframes, t rising.
function checkBoxPath(path, i) {
	const bad = () =>
		new CueError(
			`cue ${i}: "box" must be four numbers (x, y, w, h as fractions of the frame), or two or more ` +
				`keyframes [t, x, y, w, h] with t rising, got ${JSON.stringify(path)}`
		);
	if (!Array.isArray(path) || path.length < 2) throw bad();
	path.forEach((k, j) => {
		if (!Array.isArray(k) || k.length !== 5 || !k.every(isNum)) throw bad();
		if (j > 0 && k[0] <= path[j - 1][0]) throw bad();
		checkBox(k.slice(1), i);
	});
}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	if (!Array.isArray(scenario)) throw new CueError(`${cue}: expected a JSON array of cues`);

	const notes = [];
	const cues = [];
	scenario.forEach((item, i) => {
		if (typeof item !== 'object' || item === null || Array.isArray(item)) {
			throw new CueError(`cue ${i}: expected an object, got ${JSON.stringify(item)}`);
		}
		const { from, to, box, label, ask } = item;
		if (!isNum(from) || !isNum(to))
			throw new CueError(`cue ${i}: "from" and "to" must be numbers of seconds`);
		if (to <= from)
			throw new CueError(`cue ${i}: "to" (${to}) must be greater than "from" (${from})`);
		if (Array.isArray(box) && Array.isArray(box[0])) checkBoxPath(box, i);
		else checkBox(box, i);
		if (!isStr(label))
			throw new CueError(`cue ${i}: "label" must be a string, or empty for a bracket with no name`);
		if (ask !== undefined) {
			if (typeof ask !== 'object' || ask === null || Array.isArray(ask)) {
				throw new CueError(`cue ${i}: "ask" must be an object with "at", "answer" and "result"`);
			}
			if (!isNum(ask.at)) throw new CueError(`cue ${i}: "ask.at" must be a number of seconds`);
			if (!isStr(ask.answer) || !ask.answer)
				throw new CueError(`cue ${i}: "ask.answer" must be a non-empty string`);
			if (!isStr(ask.result) || !ask.result)
				throw new CueError(`cue ${i}: "ask.result" must be a non-empty string`);
		}

		// Times past the clip are clamped, not errors; a cue entirely past the
		// end is dropped with a note.
		const clipEnd = ctx.frames / ctx.fps;
		const clampT = (name, v, lo) => {
			const c = Math.min(Math.max(v, lo), clipEnd);
			if (Math.abs(c - v) > 1e-9)
				notes.push(`cue ${i}: ${name} ${v}s runs outside the clip; clamped to ${c}s`);
			return c;
		};
		const f = clampT('"from"', from, 0);
		const t = clampT('"to"', to, f);
		if (t <= f) {
			notes.push(`cue ${i}: lies entirely past the end of the clip; it will not appear`);
			return;
		}
		const at = ask ? clampT('"ask.at"', ask.at, f) : undefined;
		cues.push({
			from: f,
			to: t,
			box,
			label,
			ask: ask ? { at, answer: ask.answer, result: ask.result } : null
		});
	});
	return { cues, notes };
}

// Frames that carry any overlay: a cue is visible from `from` until its exit
// fade completes at `to + 0.15`. This is overlay.mjs's planFrames, the runs it
// also built for ffmpeg's enable expression now come from the runner.
export function frames(plan, ctx) {
	const indices = [];
	for (let i = 0; i < ctx.frames; i++) {
		const t = i / ctx.fps;
		const active = plan.cues.some((c) => t >= c.from - 1e-9 && t < c.to + 0.15 - 1e-6);
		if (active) indices.push(i);
	}
	return indices;
}
