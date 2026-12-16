// The tile scene: one of the site's 8-bit tiles, full frame on the ink, with the
// chain header over it and its own step lit. It is the flash that opens a
// chapter of the reel. The tile is a still (a master of the chain strip) or a
// clip animated from that master; either way the node side brings every frame
// down onto the tile's grid of cells, 160 by 100, and the page draws the cells
// as hard blocks with the glow the site's tiles carry.
//
//   npm run film -- part tile film/cues/tile/verify.json --still 1.0 verify.png
//
// The cue file is an object:
//   { "seconds": 2.5, "chain": ["sense", "plan", "effect", "verify"], "step": 3,
//     "caption": "verify · swarm · circles the stack",
//     "clip": "reel/tiles/verify/happyhorse-swarm-1214x758.mp4", "from": 0 }
// One of "still" (a picture) and "clip" (a video) is the tile, found as it is
// given, then under the repository root, then under the footage root. "from" is
// seconds into the clip. With a clip "seconds" defaults to what is left of it;
// with a still it has to be given. "grid" is the cell count, [160, 100] unless
// set. "readout", when given, is the foot readout's own spec, as rts has it:
// { "left": [["units", "12"]], "task": [40, 100] }.
import { loadConfig, repoRoot } from '../../lib/config.mjs';
import { curveTable, gridFrames, probe } from '../../lib/ffmpeg.mjs';
import { resolveInput } from '../../lib/paths.mjs';

export const name = 'tile';
export const mode = 'frames';

class CueError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// The site's chain in its four words, and the grid every one of its tiles is
// set on (make-strip.py's GRID).
const STEPS = ['sense', 'plan', 'effect', 'verify'];
const GRID = [160, 100];
const KEYS = ['seconds', 'chain', 'step', 'caption', 'readout', 'still', 'clip', 'from', 'grid'];

function findFile(p, where) {
	if (typeof p !== 'string' || !p) throw new CueError(`${where} must be a path`);
	const file = resolveInput(p, [repoRoot(), loadConfig().footage]);
	if (!file) throw new CueError(`${where}: cannot read ${p}`);
	return file;
}

// The cue read and checked, but nothing read from disk yet.
function read(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		throw new CueError(`${cue}: expected a JSON object`);
	}
	const extra = Object.keys(scenario).filter((k) => !KEYS.includes(k));
	if (extra.length) {
		throw new CueError(
			`${cue}: unknown key${extra.length > 1 ? 's' : ''} ${extra.map((k) => `"${k}"`).join(', ')}` +
				`; allowed keys are ${KEYS.map((k) => `"${k}"`).join(', ')}`
		);
	}
	const { seconds, chain, step, caption, readout, still, clip, from, grid } = scenario;

	if ((still === undefined) === (clip === undefined)) {
		throw new CueError(`${cue}: the tile is one of "still" (a picture) or "clip" (a video)`);
	}
	if (seconds !== undefined && (!isNum(seconds) || seconds <= 0)) {
		throw new CueError(
			`${cue}: "seconds" must be a positive number, got ${JSON.stringify(seconds)}`
		);
	}
	const steps = chain === undefined ? STEPS : chain;
	if (!Array.isArray(steps) || !steps.length || steps.some((s) => typeof s !== 'string' || !s)) {
		throw new CueError(`${cue}: "chain" must be a list of steps, got ${JSON.stringify(chain)}`);
	}
	if (step === undefined || !Number.isInteger(step) || step < 0 || step >= steps.length) {
		throw new CueError(
			`${cue}: "step" must be the index of the lit step, 0 to ${steps.length - 1}, got ${JSON.stringify(step)}`
		);
	}
	if (caption !== undefined && typeof caption !== 'string') {
		throw new CueError(`${cue}: "caption" must be a string, got ${JSON.stringify(caption)}`);
	}
	let out = null;
	if (readout !== undefined) {
		const r = readout;
		const bad = () =>
			new CueError(
				`${cue}: "readout" must be { "left": [["name", "value"], ...], "task": [from, to] }, got ${JSON.stringify(r)}`
			);
		if (typeof r !== 'object' || r === null || Array.isArray(r)) throw bad();
		if (Object.keys(r).some((k) => k !== 'left' && k !== 'task')) throw bad();
		if (
			!Array.isArray(r.left) ||
			r.left.some(
				(pair) =>
					!Array.isArray(pair) ||
					pair.length !== 2 ||
					typeof pair[0] !== 'string' ||
					!(typeof pair[1] === 'string' || isNum(pair[1]))
			) ||
			!Array.isArray(r.task) ||
			r.task.length !== 2 ||
			!r.task.every(isNum)
		) {
			throw bad();
		}
		out = { left: r.left.map((pair) => [pair[0], String(pair[1])]), task: r.task };
	}
	if (clip === undefined && from !== undefined) {
		throw new CueError(`${cue}: "from" is seconds into a clip, and the tile is a still`);
	}
	if (from !== undefined && (!isNum(from) || from < 0)) {
		throw new CueError(
			`${cue}: "from" must be a number of seconds, 0 or more, got ${JSON.stringify(from)}`
		);
	}
	const cells = grid === undefined ? GRID : grid;
	if (
		!Array.isArray(cells) ||
		cells.length !== 2 ||
		!cells.every((n) => Number.isInteger(n) && n > 0)
	) {
		throw new CueError(`${cue}: "grid" must be two numbers of cells, got ${JSON.stringify(grid)}`);
	}
	return {
		seconds,
		steps,
		step,
		caption,
		readout: out,
		still,
		clip,
		from: from ?? 0,
		grid: cells
	};
}

// The tile's file, for the part's key.
export function sources(scenario, ctx) {
	const spec = read(scenario, ctx);
	return [findFile(spec.clip ?? spec.still, `"${spec.clip !== undefined ? 'clip' : 'still'}"`)];
}

export async function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const spec = read(scenario, ctx);
	const notes = [];
	const [gw, gh] = spec.grid;
	const isClip = spec.clip !== undefined;
	const file = findFile(spec.clip ?? spec.still, `"${isClip ? 'clip' : 'still'}"`);

	let seconds = spec.seconds;
	let total;
	let clipInfo = null;
	if (isClip) {
		clipInfo = await probe(file);
		const left = clipInfo.frames / clipInfo.fps - spec.from;
		if (left <= 0) {
			throw new CueError(
				`${cue}: "from" ${spec.from}s is past the end of ${spec.clip} (${(clipInfo.frames / clipInfo.fps).toFixed(2)}s)`
			);
		}
		if (seconds === undefined) seconds = left;
	}
	total = Math.max(1, Math.round(seconds * ctx.fps));

	// Every frame of the tile on its grid, each cell the average of the pixels
	// over it. A still gives one frame; a clip gives as many as it has.
	const { bytes, frames } = await gridFrames({
		input: file,
		width: gw,
		height: gh,
		frames: total,
		from: spec.from,
		fps: ctx.fps
	});
	if (frames < total) {
		notes.push(
			`${isClip ? 'the clip' : 'the still'} gives ${frames} of ${total} frames; the last one holds to the end`
		);
	}
	if (isClip) {
		notes.push(
			`${spec.clip}: ${clipInfo.width}x${clipInfo.height}, ${clipInfo.frames} frames at ${clipInfo.num}/${clipInfo.den}, from ${spec.from}s`
		);
	}

	// The curve the glow takes its cells through, drawn by ffmpeg as it drew the
	// site's tiles'.
	const curve = await curveTable();

	return {
		seconds: total / ctx.fps,
		total,
		fps: ctx.fps,
		grid: [gw, gh],
		pixels: bytes.toString('base64'),
		frames,
		curve,
		chain: spec.steps,
		step: spec.step,
		caption: spec.caption ?? null,
		readout: spec.readout,
		notes
	};
}

// Every frame of a flash carries the tile, so there is nothing to skip.
export function frames() {
	return null;
}
