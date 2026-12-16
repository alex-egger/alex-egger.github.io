// The picture scene, moved from /home/seneca/Videos/site-film/tools/picture/picture.mjs:
// the site's operating picture, drawn in the plate language of the site. A cue file says
// what stands on the plate: tracks converging on a target, the sensors and effectors
// around them, links between them, an ask on an effector, a readout along the foot, the
// chain header, a trace strip. The plate itself (contours, tick ruler, sweep) is drawn
// the way the site draws it, ported here from src/lib/plate the way picture.mjs ported
// it, and handed to the page ready-made, as picture.mjs's pageHtml embedded it.
//
// mode is "auto": with a shot the scene is an overlay whose page is transparent where
// nothing is drawn (picture.mjs's --transparent, laid over footage), without one it
// owns the frame on the ink. The page reads F.mode and paints its ground accordingly,
// and frames(plan, ctx) is null: every frame carries the picture.
//
//   npm run film -- part picture film/cues/picture/interlude.picture.json
//   npm run film -- part picture film/cues/picture/05-warehouse.picture.json \
//     --shot reel/swarm/shots/05-warehouse.mp4

export const name = 'picture';
export const mode = 'auto';

class ScenarioError extends Error {}

// The trace strip's own layout constants, as picture.mjs's TRACE kept them. The strip's
// geometry in pixels is worked out here from these, where traceHtml worked it out on the
// old node side, so the page only has to build and fill.
const TRACE = { pad: 16, idCol: 70, gapId: 10, headH: 24, rowH: 32, rowGap: 8, segGap: 2 };

// The plate's own coordinate box, as on the site. The outermost contour's 268 units are
// named where the ring family is built, below; the box's size in pixels is the page's
// business, since a safe area scales it.
const PLATE_UNITS = 600;
const ORDERS = [2, 3, 4, 5, 7];

// random.ts: mulberry32, so the plate is the same plate every frame and every run.
function seeded(seed) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// contours.ts: a family of nested closed curves, every fourth one drawn heavier. Same
// orders, same growth, same drift as the site's, so the rings read as the site's rings.
function contourFamily({ count, points, centre, inner, outer, seed }) {
	const TAU = Math.PI * 2;
	const random = seeded(seed);
	const waves = ORDERS.map((order) => ({
		order,
		amp: (0.045 + random() * 0.06) / Math.sqrt(order / 2),
		phase: random() * TAU,
		drift: (random() - 0.5) * 0.9
	}));
	const rings = [];
	for (let level = 0; level < count; level += 1) {
		const depth = count === 1 ? 0 : level / (count - 1);
		const radius = inner * (outer / inner) ** depth;
		const ring = [];
		for (let step = 0; step < points; step += 1) {
			const angle = (step / points) * TAU;
			const swell = waves.reduce(
				(sum, wave) =>
					sum + wave.amp * Math.sin(wave.order * angle + wave.phase + wave.drift * depth),
				1
			);
			const r = radius * swell;
			ring.push(
				`${(centre.x + r * Math.cos(angle)).toFixed(1)} ${(centre.y + r * Math.sin(angle)).toFixed(1)}`
			);
		}
		rings.push({ d: `M${ring.join('L')}Z`, depth, index: level % 4 === 0 });
	}
	return rings;
}

// ruler.ts: a tick every step, a longer one every major steps. The site hangs the y ruler
// off its right edge; picture.mjs was told to keep it on the left, so the ticks reach in
// from there.
function rulerPath(axis, { size, step, major, tick, majorTick }) {
	const marks = [];
	for (let at = 0; at <= size; at += step) {
		const reach = at % major === 0 ? majorTick : tick;
		marks.push(axis === 'x' ? `M${at} 0V${reach}` : `M0 ${at}H${reach}`);
	}
	return marks.join('');
}

// The plate, in one of three weights. "full" is the plate as the site draws it. "ring"
// keeps only the outermost contour and the dashed cross, drawn solid and left to the
// box's own 55% opacity, so nothing fights a photograph underneath. "none" is answered
// by the page, which leaves the whole box out.
function plateSvgMarkup(mode) {
	const rings = contourFamily({
		count: 13,
		points: 48,
		centre: { x: 300, y: 300 },
		inner: 22,
		outer: 268,
		seed: 20261208
	});
	let paths;
	if (mode === 'ring') {
		const outer = rings[rings.length - 1];
		paths = `<path d="${outer.d}" style="stroke-opacity:1"/>`;
	} else {
		// plate.css keeps the innermost rings brightest and indexes every fourth; the same
		// numbers are baked in here as styles.
		paths = rings
			.map((ring) => {
				const opacity = ring.index ? 0.66 - ring.depth * 0.28 : 0.34 - ring.depth * 0.18;
				return `<path d="${ring.d}" style="stroke-opacity:${opacity.toFixed(3)}"/>`;
			})
			.join('');
	}
	const cross =
		mode === 'ring'
			? '<path class="cross" d="M300 0V600M0 300H600" style="stroke-opacity:1"/>'
			: '<path class="cross" d="M300 0V600M0 300H600"/>';
	const EDGE = { size: PLATE_UNITS, step: 10, major: 50, tick: 5, majorTick: 11 };
	const ticks =
		mode === 'full'
			? `<path class="ticks" d="${rulerPath('x', EDGE)}${rulerPath('y', EDGE)}"/>`
			: '';
	return (
		`<svg viewBox="0 0 ${PLATE_UNITS} ${PLATE_UNITS}">` +
		`<g class="rings">${paths}</g>` +
		cross +
		ticks +
		`</svg>`
	);
}

// The scenario, and what makes one malformed: picture.mjs's loadScenario, message for
// message. The cue file's path names itself the way the old tool's own path did.
export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const no = (msg) => {
		throw new ScenarioError(`${cue}: ${msg}`);
	};
	const s = scenario;

	if (typeof s !== 'object' || s === null || Array.isArray(s))
		no('the scenario must be a JSON object');
	const KEYS = [
		'seconds',
		'caption',
		'target',
		'tracks',
		'sensors',
		'effectors',
		'links',
		'readout',
		'chain',
		'trace',
		'labels',
		'collapseRadius',
		'plate',
		'sweep',
		'marksOpacity'
	];
	const extra = Object.keys(s).filter((k) => !KEYS.includes(k));
	if (extra.length)
		no(
			'unknown key' +
				(extra.length > 1 ? 's' : '') +
				' ' +
				extra.map((k) => '"' + k + '"').join(', ')
		);

	if (typeof s.seconds !== 'number' || !Number.isFinite(s.seconds) || s.seconds <= 0)
		no('seconds must be a positive number');
	if (s.caption !== undefined && (typeof s.caption !== 'string' || s.caption.length === 0))
		no('caption must be a non-empty string');

	const num = (v, where) => {
		if (typeof v !== 'number' || !Number.isFinite(v))
			no(where + ' must be a number, got ' + JSON.stringify(v));
		return v;
	};
	const text = (v, where) => {
		if (typeof v !== 'string' || v.length === 0)
			no(where + ' must be a non-empty string, got ' + JSON.stringify(v));
		return v;
	};
	// Everything stands by fractions of the plate's box, so nothing may fall outside 0 to 1.
	const point = (v, where) => {
		if (!Array.isArray(v) || v.length !== 2) no(where + ' must be [x, y]');
		num(v[0], where + '[0]');
		num(v[1], where + '[1]');
		if (v[0] < 0 || v[0] > 1 || v[1] < 0 || v[1] > 1)
			no(
				where +
					' = [' +
					v[0] +
					', ' +
					v[1] +
					'] is outside the plate box; both parts must be 0 to 1'
			);
		return v;
	};
	const inClip = (v, where) => {
		num(v, where);
		if (v < 0 || v > s.seconds)
			no(where + ' = ' + v + ' lies outside the clip (0 to ' + s.seconds + ' s)');
		return v;
	};
	const arr = (v, where) => {
		if (v === undefined) return [];
		if (!Array.isArray(v)) no(where + ' must be an array');
		return v;
	};
	const keys = (obj, allowed, where) => {
		const bad = Object.keys(obj).filter((k) => !allowed.includes(k));
		if (bad.length)
			no(
				where +
					' has unknown key' +
					(bad.length > 1 ? 's' : '') +
					' ' +
					bad.map((k) => '"' + k + '"').join(', ')
			);
	};
	const ids = new Set();
	const claim = (id, where) => {
		if (ids.has(id)) no(where + ': the id "' + id + '" is used twice');
		ids.add(id);
	};

	if (!s.target) no('target is required');
	keys(s.target, ['at', 'label', 'id'], 'target');
	const target = {
		at: point(s.target.at, 'target.at'),
		label: text(s.target.label, 'target.label'),
		id: s.target.id === undefined ? s.target.label : text(s.target.id, 'target.id')
	};
	claim(target.id, 'target');

	const tracks = arr(s.tracks, 'tracks').map((tr, i) => {
		const where = 'tracks[' + i + ']';
		keys(tr, ['id', 'from', 'to', 'start', 'end'], where);
		const id = text(tr.id, where + '.id');
		claim(id, where);
		const start = inClip(num(tr.start, where + '.start'), where + '.start');
		const end = inClip(num(tr.end, where + '.end'), where + '.end');
		if (end <= start) no(where + ': end (' + end + ') must be after start (' + start + ')');
		return {
			id,
			from: point(tr.from, where + '.from'),
			to: point(tr.to, where + '.to'),
			start,
			end
		};
	});

	const sensors = arr(s.sensors, 'sensors').map((sn, i) => {
		const where = 'sensors[' + i + ']';
		keys(sn, ['id', 'at'], where);
		const id = text(sn.id, where + '.id');
		claim(id, where);
		return { id, at: point(sn.at, where + '.at') };
	});

	const effectors = arr(s.effectors, 'effectors').map((ef, i) => {
		const where = 'effectors[' + i + ']';
		keys(ef, ['id', 'at', 'ask'], where);
		const id = text(ef.id, where + '.id');
		claim(id, where);
		const eff = { id, at: point(ef.at, where + '.at'), ask: null };
		if (ef.ask !== undefined && ef.ask !== null) {
			keys(ef.ask, ['at', 'answer', 'result'], where + '.ask');
			eff.ask = {
				at: inClip(num(ef.ask.at, where + '.ask.at'), where + '.ask.at'),
				answer: text(ef.ask.answer, where + '.ask.answer'),
				result: text(ef.ask.result, where + '.ask.result')
			};
		}
		return eff;
	});

	const links = arr(s.links, 'links').map((lk, i) => {
		const where = 'links[' + i + ']';
		keys(lk, ['from', 'to', 'at'], where);
		const from = text(lk.from, where + '.from');
		const to = text(lk.to, where + '.to');
		if (!ids.has(from)) no(where + '.from "' + from + '" matches no element');
		if (!ids.has(to)) no(where + '.to "' + to + '" matches no element');
		return { from, to, at: inClip(num(lk.at, where + '.at'), where + '.at') };
	});

	let readout = null;
	if (s.readout !== undefined) {
		keys(s.readout, ['tracks', 'sensors', 'effectors', 'task'], 'readout');
		const count = (v, where) => {
			if (!Number.isInteger(v) || v < 0)
				no(where + ' must be a whole number of 0 or more, got ' + JSON.stringify(v));
			return v;
		};
		if (!Array.isArray(s.readout.task) || s.readout.task.length !== 2)
			no('readout.task must be [from, to]');
		const a = num(s.readout.task[0], 'readout.task[0]');
		const b = num(s.readout.task[1], 'readout.task[1]');
		if (b < a) no('readout.task must rise: ' + b + ' is below ' + a);
		readout = {
			tracks: count(s.readout.tracks, 'readout.tracks'),
			sensors: count(s.readout.sensors, 'readout.sensors'),
			effectors: count(s.readout.effectors, 'readout.effectors'),
			task: [a, b]
		};
	}

	// The chain header: words and the times they light, both from the file.
	let chain = null;
	if (s.chain !== undefined) {
		keys(s.chain, ['steps', 'at'], 'chain');
		if (!Array.isArray(s.chain.steps) || s.chain.steps.length === 0)
			no('chain.steps must be a non-empty array of words');
		s.chain.steps.forEach((w, i) => text(w, 'chain.steps[' + i + ']'));
		if (!Array.isArray(s.chain.at) || s.chain.at.length !== s.chain.steps.length)
			no('chain.at must carry one time per chain.steps entry');
		const ats = s.chain.at.map((v, i) =>
			inClip(num(v, 'chain.at[' + i + ']'), 'chain.at[' + i + ']')
		);
		for (let i = 1; i < ats.length; i++) {
			if (ats[i] <= ats[i - 1])
				no(
					'chain.at must rise: chain.at[' +
						i +
						'] = ' +
						ats[i] +
						' is not after chain.at[' +
						(i - 1) +
						'] = ' +
						ats[i - 1]
				);
		}
		chain = { steps: s.chain.steps.slice(), at: ats };
	}

	// The trace strip: one row per agent, its steps timed against the clip.
	let trace = null;
	if (s.trace !== undefined) {
		keys(s.trace, ['x', 'y', 'width', 'rows', 'order'], 'trace');
		const tx = num(s.trace.x, 'trace.x');
		const ty = num(s.trace.y, 'trace.y');
		const tw = num(s.trace.width, 'trace.width');
		if (tx < 0 || tx > 1 || ty < 0 || ty > 1 || tw < 0 || tw > 1)
			no('trace.x, trace.y and trace.width must be 0 to 1, as fractions of the frame');
		if (tx + tw > 1)
			no('trace.x + trace.width (' + (tx + tw) + ') runs off the right of the frame');
		if (!Array.isArray(s.trace.order) || s.trace.order.length === 0)
			no('trace.order must be a non-empty array of step names');
		s.trace.order.forEach((n, i) => text(n, 'trace.order[' + i + ']'));
		if (!Array.isArray(s.trace.rows) || s.trace.rows.length === 0)
			no('trace.rows must be a non-empty array');
		const rowIds = new Set();
		const rows = s.trace.rows.map((r, i) => {
			const where = 'trace.rows[' + i + ']';
			keys(r, ['id', 'steps'], where);
			const id = text(r.id, where + '.id');
			if (rowIds.has(id)) no(where + ': the row id "' + id + '" is used twice');
			rowIds.add(id);
			if (typeof r.steps !== 'object' || r.steps === null || Array.isArray(r.steps))
				no(where + '.steps must be an object of step name to time');
			const steps = {};
			for (const [k, v] of Object.entries(r.steps)) {
				steps[k] = inClip(num(v, where + '.steps.' + k), where + '.steps.' + k);
			}
			if (steps.ask !== undefined && steps.answer !== undefined && steps.answer <= steps.ask) {
				no(
					where +
						': steps.answer (' +
						steps.answer +
						') must be after steps.ask (' +
						steps.ask +
						')'
				);
			}
			return { id, steps };
		});
		trace = { x: tx, y: ty, width: tw, rows, order: s.trace.order.slice() };
		// The strip's layout in whole pixels, as traceHtml worked it out on the old node
		// side, so the page only has to build and fill.
		const width = Math.round(tw * ctx.width);
		trace.left = Math.round(tx * ctx.width);
		trace.top = Math.round(ty * ctx.height);
		trace.width = width;
		const barW = width - 2 * TRACE.pad - TRACE.idCol - TRACE.gapId;
		trace.segW = (barW - (trace.order.length - 1) * TRACE.segGap) / trace.order.length;
	}

	// Collapsed labels, and the plate modes for laying the picture over footage.
	let labels = 'each';
	if (s.labels !== undefined) {
		if (s.labels !== 'each' && s.labels !== 'collapse') no('labels must be "each" or "collapse"');
		labels = s.labels;
	}
	let collapseRadius = 0.035;
	if (s.collapseRadius !== undefined) {
		num(s.collapseRadius, 'collapseRadius');
		if (s.collapseRadius < 0 || s.collapseRadius > 1)
			no('collapseRadius must be 0 to 1, in plate-box units');
		collapseRadius = s.collapseRadius;
	}
	let plate = 'full';
	if (s.plate !== undefined) {
		if (s.plate !== 'full' && s.plate !== 'ring' && s.plate !== 'none')
			no('plate must be "full", "ring" or "none"');
		plate = s.plate;
	}
	let sweep = true;
	if (s.sweep !== undefined) {
		if (typeof s.sweep !== 'boolean') no('sweep must be true or false');
		sweep = s.sweep;
	}
	let marksOpacity = 1;
	if (s.marksOpacity !== undefined) {
		num(s.marksOpacity, 'marksOpacity');
		if (s.marksOpacity < 0 || s.marksOpacity > 1)
			no('marksOpacity must be 0 to 1; it quiets the plate drawing itself, not the marks on it');
		marksOpacity = s.marksOpacity;
	}

	return {
		seconds: s.seconds,
		caption: s.caption,
		target,
		tracks,
		sensors,
		effectors,
		links,
		readout,
		chain,
		trace,
		labels,
		collapseRadius,
		plate,
		sweep,
		marksOpacity,
		// The plate's own markup, built here where picture.mjs's pageHtml built it, so the
		// page only has to place it into its box.
		plateMarkup: plateSvgMarkup(plate)
	};
}

// Every frame of the picture carries the picture, so there is nothing to skip.
export function frames() {
	return null;
}
