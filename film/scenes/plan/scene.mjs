// The plan scene: the plan step in its plainest form, a terminal table of the
// tracks with the chosen route marked. It follows the chart and the radar scope
// in the reel and agrees with them: the same ten tracks, the same target, the
// same escort. The block sits centred in the content box on the site's ink with
// the card's grain, in the cards' type. The prompt line types at 28 characters
// a second with the lime `$ `; the rest of the block arrives line by line at
// its own time, the way the cards' untyped lines do; the run ask is the shared
// typed ask, and its result comes in lime as the ask's result does.
//
// Nothing on the table is invented: each row's course is computed from the
// track's own line (the compass point from the direction of travel, the lane
// from the cue), and the kilometres to intercept are computed from the
// coordinates at the moment the plan is made, the tracks at the end of their
// courses, with the reel's equirectangular approximation, the one the scope
// projects about the site: x_km = (lon - lon0) * 111.32 * cos(lat0), y_km =
// (lat - lat0) * 110.57. The ETAs are illustrative, as the numbers on these
// screens are, and come as the cue carries them.
//
//   npm run film -- part plan film/cues/plan/north-sea.json --still 2.2 plan.png

export const name = 'plan';
export const mode = 'frames';

class CueError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string';

// The plan's type size, on the 1080 design grid. It is a size over the cards'
// 26: thirty does not fit the framed box with the furniture reserved, twenty
// eight does.
const FONT = 28;

// The reel's projection, the scope's own three numbers: the site it projects
// about stands at 54.12 N, and the kilometres run at 111.32 km a degree of
// latitude, 111.32 * cos(lat0) a degree of longitude.
const LAT0 = 54.12;
const KX_PER_DEG = 111.32;
const KY_PER_DEG = 110.57;
const COS0 = Math.cos((LAT0 * Math.PI) / 180);

// The compass the courses are named with: the eight winds and the three
// in-between points of the southern semicircle, the ten courses the reel's
// tracks run. The bearing reads the track's own line of degrees, the way the
// sketch's courses were made; the chart's projection stretches east and west
// for the drawing, and the named wind reads the line itself.
const ROSE = [
	['N', 0],
	['NE', 45],
	['E', 90],
	['SE', 135],
	['SSE', 157.5],
	['S', 180],
	['SSW', 202.5],
	['SW', 225],
	['WSW', 247.5],
	['W', 270],
	['NW', 315]
];

// The table's columns, in characters, exactly the sketch's: id, kind, course,
// eta, then the status, which starts at 36.
const COL_COURSE = 16;
const COL_ETA = 8;
const STATUS_AT = 36;

// The ask's own numbers, F.ask's: it waits 0.7 s, types at 28 characters a
// second, and brings the result up over a 0.15 s fade that starts 0.5 s after
// the answer is whole. The page keeps the same 28 as F.TYPE_SPEED.
const TYPE_SPEED = 28;
const ASK_LEAD = 0.7;
const ASK_RESULT_LAG = 0.65;
const ASK_PROMPT = 'run? [y/N] ';

function bearingDeg(from, to) {
	const dLon = to[0] - from[0];
	const dLat = to[1] - from[1];
	return ((((Math.atan2(dLon, dLat) * 180) / Math.PI) % 360) + 360) % 360;
}

function pointOf(bearing) {
	let best = ROSE[0];
	let bestD = 361;
	for (const p of ROSE) {
		const d = Math.abs(((bearing - p[1] + 540) % 360) - 180);
		if (d < bestD) {
			bestD = d;
			best = p;
		}
	}
	return best[0];
}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const no = (msg) => {
		throw new CueError(`${cue}: ${msg}`);
	};

	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		no('the scenario must be a JSON object');
	}
	const KEYS = [
		'seconds',
		'caption',
		'chain',
		'readout',
		'command',
		'lanes',
		'target',
		'effector',
		'route',
		'steps',
		'ask',
		'at'
	];
	const extra = Object.keys(scenario).filter((k) => !KEYS.includes(k));
	if (extra.length) {
		no(
			'unknown key' +
				(extra.length > 1 ? 's' : '') +
				' ' +
				extra.map((k) => `"${k}"`).join(', ') +
				'; allowed keys are ' +
				KEYS.map((k) => `"${k}"`).join(', ')
		);
	}

	const keys = (obj, allowed, where) => {
		const bad = Object.keys(obj).filter((k) => !allowed.includes(k));
		if (bad.length) {
			no(
				`${where}: unknown key${bad.length > 1 ? 's' : ''} ${bad.map((k) => `"${k}"`).join(', ')}` +
					`; allowed keys are ${allowed.map((k) => `"${k}"`).join(', ')}`
			);
		}
	};
	const text = (v, where) => {
		if (!isStr(v) || !v) no(`${where} must be a non-empty string, got ${JSON.stringify(v)}`);
		return v;
	};
	const num = (v, where) => {
		if (!isNum(v)) no(`${where} must be a number, got ${JSON.stringify(v)}`);
		return v;
	};
	const geo = (v, where) => {
		if (!Array.isArray(v) || v.length !== 2 || !v.every(isNum)) {
			no(`${where} must be [lon, lat], got ${JSON.stringify(v)}`);
		}
		if (v[0] < -180 || v[0] > 180 || v[1] < -90 || v[1] > 90) {
			no(`${where} = [${v[0]}, ${v[1]}] lies outside the world`);
		}
		return v;
	};

	if (!isNum(scenario.seconds) || scenario.seconds <= 0) {
		no(`"seconds" must be a positive number, got ${JSON.stringify(scenario.seconds)}`);
	}
	const seconds = scenario.seconds;

	const caption = text(scenario.caption, '"caption"');
	const command = text(scenario.command, '"command"');

	keys(scenario.chain, ['steps', 'at'], '"chain"');
	if (
		!Array.isArray(scenario.chain.steps) ||
		scenario.chain.steps.length === 0 ||
		!scenario.chain.steps.every((s) => isStr(s) && s)
	) {
		no('"chain.steps" must be a non-empty array of strings');
	}
	if (
		!Array.isArray(scenario.chain.at) ||
		scenario.chain.at.length !== scenario.chain.steps.length ||
		!scenario.chain.at.every((v) => isNum(v) && v >= 0)
	) {
		no('"chain.at" must be an array of seconds, one number of them for each step, 0 or more');
	}
	const chain = { steps: scenario.chain.steps, at: scenario.chain.at };

	keys(scenario.readout, ['left', 'task'], '"readout"');
	if (
		!Array.isArray(scenario.readout.left) ||
		scenario.readout.left.length === 0 ||
		!scenario.readout.left.every(
			(p) =>
				Array.isArray(p) && p.length === 2 && isStr(p[0]) && p[0] && (isStr(p[1]) || isNum(p[1]))
		)
	) {
		no('"readout.left" must be an array of [word, figure] pairs');
	}
	if (
		!Array.isArray(scenario.readout.task) ||
		scenario.readout.task.length !== 2 ||
		!scenario.readout.task.every(isNum) ||
		scenario.readout.task[0] < 0 ||
		scenario.readout.task[1] < scenario.readout.task[0]
	) {
		no('"readout.task" must be [from, to], two numbers, the second the same or larger');
	}
	const readout = { left: scenario.readout.left, task: scenario.readout.task };

	if (!Array.isArray(scenario.lanes) || scenario.lanes.length === 0) {
		no('"lanes" must be a non-empty array of the tracks, in table order');
	}
	const ids = new Set();
	const lanes = scenario.lanes.map((item, i) => {
		const where = `lane ${i}`;
		if (typeof item !== 'object' || item === null || Array.isArray(item)) {
			no(`${where} must be an object, got ${JSON.stringify(item)}`);
		}
		keys(item, ['id', 'kind', 'from', 'to', 'lane', 'eta', 'status'], where);
		const id = text(item.id, `${where} ("${item.id ?? ''}").id`);
		if (ids.has(id)) no(`${where}: the id "${id}" is used twice`);
		ids.add(id);
		const kind = text(item.kind, `${where} ("${id}").kind`);
		const from = geo(item.from, `${where} ("${id}").from`);
		const to = geo(item.to, `${where} ("${id}").to`);
		let lane = null;
		if (item.lane !== undefined) lane = text(item.lane, `${where} ("${id}").lane`);
		if (!isStr(item.eta) || !/^\d{2}:\d{2}$/.test(item.eta)) {
			no(`${where} ("${id}").eta must look like "00:00", got ${JSON.stringify(item.eta)}`);
		}
		const status = text(item.status, `${where} ("${id}").status`);
		return { id, kind, from, to, lane, eta: item.eta, status };
	});

	const target = text(scenario.target, '"target"');
	const targetRow = lanes.find((tr) => tr.id === target);
	if (!targetRow) no(`"target" "${target}" matches no lane id`);

	keys(scenario.effector, ['id', 'at'], '"effector"');
	const effector = {
		id: text(scenario.effector.id, '"effector.id"'),
		at: geo(scenario.effector.at, '"effector.at"')
	};

	keys(scenario.route, ['verb', 'asks'], '"route"');
	const verb = text(scenario.route.verb, '"route.verb"');
	if (
		!Array.isArray(scenario.route.asks) ||
		scenario.route.asks.length === 0 ||
		!scenario.route.asks.every((a) => isStr(a) && a)
	) {
		no('"route.asks" must be a non-empty array of strings');
	}
	const asks = scenario.route.asks;

	if (
		!Array.isArray(scenario.steps) ||
		scenario.steps.length === 0 ||
		!scenario.steps.every((s) => isStr(s) && s)
	) {
		no('"steps" must be a non-empty array of strings');
	}
	const steps = scenario.steps;

	keys(scenario.ask, ['at', 'answer', 'result'], '"ask"');
	const ask = {
		at: num(scenario.ask.at, '"ask.at"'),
		answer: text(scenario.ask.answer, '"ask.answer"'),
		result: text(scenario.ask.result, '"ask.result"')
	};

	keys(scenario.at, ['prompt', 'table', 'rowGap', 'route', 'routeGap'], '"at"');
	const at = {
		prompt: num(scenario.at.prompt, '"at.prompt"'),
		table: num(scenario.at.table, '"at.table"'),
		rowGap: num(scenario.at.rowGap, '"at.rowGap"'),
		route: num(scenario.at.route, '"at.route"'),
		routeGap: num(scenario.at.routeGap, '"at.routeGap"')
	};

	// The courses, computed: the compass point from the track's own line, the
	// lane suffix from the cue. The row text is the sketch's columns, padded so
	// the table reads in columns.
	const notes = [];
	const rows = lanes.map((tr, i) => {
		const point = pointOf(bearingDeg(tr.from, tr.to));
		const course = tr.lane ? `${point} · ${tr.lane}` : point;
		const head =
			tr.id.padEnd(6) + tr.kind.padEnd(6) + course.padEnd(COL_COURSE) + tr.eta.padEnd(COL_ETA);
		const len = STATUS_AT + tr.status.length;
		if (len > maxChars(ctx)) {
			no(
				`lane ${i} ("${tr.id}"): its line is ${len} characters, past the content box's ${maxChars(ctx)}`
			);
		}
		return {
			id: tr.id,
			at: at.table + (i + 1) * at.rowGap,
			head,
			status: tr.status,
			mark: tr.id === target
		};
	});

	// The kilometres to intercept: between the effector and the target at the
	// moment the plan is made, the tracks at the end of their courses, in the
	// reel's kilometres about the site.
	const dLon = (effector.at[0] - targetRow.to[0]) * KX_PER_DEG * COS0;
	const dLat = (effector.at[1] - targetRow.to[1]) * KY_PER_DEG;
	const km = Math.round(Math.hypot(dLon, dLat));

	const routeLine =
		'route'.padEnd(8) + `${target} · ${verb} ${effector.id} · ${km} km to intercept`;
	const stepsLine = 'steps'.padEnd(8) + steps.map((s, i) => `${i + 1} ${s}`).join('   ');
	const asksLine = 'asks'.padEnd(8) + asks.map((a, i) => `${i + 1}: ${a}`).join('   ');
	const headerText =
		'ID'.padEnd(6) +
		'KIND'.padEnd(6) +
		'COURSE'.padEnd(COL_COURSE) +
		'ETA'.padEnd(COL_ETA) +
		'STATUS';
	for (const [label, line] of [
		['the header', headerText],
		['the route line', routeLine],
		['the steps line', stepsLine],
		['the asks line', asksLine]
	]) {
		if (line.length > maxChars(ctx)) {
			no(`${label} is ${line.length} characters, past the content box's ${maxChars(ctx)}`);
		}
	}

	// The clip's last frame: a line must be whole by then, or the time is wrong.
	const lastFrame = (Math.round(seconds * ctx.fps) - 1) / ctx.fps;
	const promptEnd = at.prompt + command.length / TYPE_SPEED;
	if (promptEnd > lastFrame) {
		no(
			`the prompt line is still typing at the end: it is whole at ${promptEnd.toFixed(3)}s` +
				`, the clip's last frame is at ${lastFrame.toFixed(3)}s`
		);
	}
	const askTextEnd = ask.at + ASK_LEAD + (ASK_PROMPT.length + ask.answer.length) / TYPE_SPEED;
	if (askTextEnd > lastFrame) {
		no(
			`"ask.at" ${ask.at} leaves the ask's line unfinished at the end: it is whole at` +
				` ${askTextEnd.toFixed(3)}s, the clip's last frame is at ${lastFrame.toFixed(3)}s`
		);
	}
	const askResultAt = ask.at + ASK_LEAD + ask.answer.length / TYPE_SPEED + ASK_RESULT_LAG;
	if (askResultAt > lastFrame) {
		no(
			`"ask.at" ${ask.at} leaves the result line unfinished at the end: it is whole at` +
				` ${askResultAt.toFixed(3)}s, the clip's last frame is at ${lastFrame.toFixed(3)}s`
		);
	}
	if (at.table >= seconds) {
		notes.push(
			`the table's time ${at.table}s is after the clip ends (${seconds}s); it will not appear`
		);
	}
	if (at.route >= seconds) {
		notes.push(
			`the route block's time ${at.route}s is after the clip ends (${seconds}s); it will not appear`
		);
	}

	return {
		seconds,
		font: FONT,
		caption,
		chain,
		readout,
		prompt: { at: at.prompt, text: command },
		header: { at: at.table, text: headerText },
		rows,
		summary: [
			{ at: at.route, text: routeLine },
			{ at: at.route + at.routeGap, text: stepsLine },
			{ at: at.route + 2 * at.routeGap, text: asksLine }
		],
		ask,
		notes
	};
}

// The content box's width in characters, at the plan's type size. The page
// measures the real face for its centring; this side bounds the lines with the
// face's own advance, 0.6 em, and the furniture's margin either side.
function maxChars(ctx) {
	const PAD = 44;
	return Math.floor((ctx.width - 2 * PAD) / (0.6 * FONT));
}

// Every frame of the plan carries the plan, so there is nothing to skip.
export function frames() {
	return null;
}
