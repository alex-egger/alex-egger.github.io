// The scope scene: the radar's own plan-position indicator, the chart's other
// half. One round display on the site's ink: range rings and their kilometres,
// bearing ticks and the cardinal letters, a trace turning once every `sweep`
// seconds with its afterglow behind it, the coast inside range as faint speckled
// clutter, the same ten tracks as blips that flare when the trace passes them,
// and A03, the chart's target, held in a lime lock bracket with its range.
// Everything is given in longitude and latitude and projected about the radar
// site with the chart's equirectangular approximation: x_km = (lon - lon0) *
// 111.32 * cos(lat0), y_km = (lat - lat0) * 110.57, north up, then to the disc
// by the range scale. The page knows the safe area, so it sizes the disc to the
// content box itself; this side validates the cue and bakes the coastline into
// kilometres about the site, which the page then scales.
//
//   npm run film -- part scope film/cues/scope/north-sea.json --still 1.5 /tmp/scope.png

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const name = 'scope';
export const mode = 'frames';

class CueError extends Error {}

// The radar the scope is the display of. It sits on a headland of England's
// east coast; the projection runs about it.
export const SITE = [-0.1, 54.12];
const KX_PER_DEG = 111.32;
const KY_PER_DEG = 110.57;
const COS0 = Math.cos((SITE[1] * Math.PI) / 180);

// The coastline, from the Natural Earth 1:50m land polygons (public domain) in
// `film/data/`, the one copy the chart scene reads too. Rings are clipped in
// longitude and latitude to a box a little larger than the range circle,
// projected to kilometres about the site, and simplified with Douglas-Peucker so
// the plan stays small. The page draws them clipped to the disc.
const COAST_TOL_KM = 0.9; // about 1.2 px of error at the largest disc
const COAST_MIN_AREA_KM2 = 4;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string';

function fail(cue, message) {
	throw new CueError(`${cue}: ${message}`);
}

function checkGeo(v, cue, where) {
	if (!Array.isArray(v) || v.length !== 2 || !v.every(isNum)) {
		fail(cue, `${where} must be [lon, lat], got ${JSON.stringify(v)}`);
	}
	if (v[0] < -180 || v[0] > 180 || v[1] < -90 || v[1] > 90) {
		fail(cue, `${where} = [${v[0]}, ${v[1]}] lies outside the world`);
	}
	return v;
}

// The km projection, shared by the coast bake and the track-range notes.
function toKm(p) {
	return [(p[0] - SITE[0]) * KX_PER_DEG * COS0, (p[1] - SITE[1]) * KY_PER_DEG];
}

// ---------------------------------------------------------------------------
// The coast: the land polygons as kilometres about the site
// ---------------------------------------------------------------------------

// Sutherland-Hodgman: clip one ring (array of [lon, lat]) against the box, so a
// polygon that straddles the range edge closes along it and its fill stays true.
const EDGES = [
	{ axis: 0, bound: 0, keepMin: true },
	{ axis: 0, bound: 1, keepMin: false },
	{ axis: 1, bound: 0, keepMin: true },
	{ axis: 1, bound: 1, keepMin: false }
];

function clipRing(ring, box) {
	let poly = ring;
	for (const e of EDGES) {
		if (poly.length === 0) break;
		const bound = box[e.axis][e.bound];
		const out = [];
		for (let i = 0; i < poly.length; i++) {
			const cur = poly[i];
			const prev = poly[(i + poly.length - 1) % poly.length];
			const curIn = e.keepMin ? cur[e.axis] >= bound : cur[e.axis] <= bound;
			const prevIn = e.keepMin ? prev[e.axis] >= bound : prev[e.axis] <= bound;
			if (curIn) {
				if (!prevIn) out.push(crossing(prev, cur, e.axis, bound));
				out.push(cur);
			} else if (prevIn) {
				out.push(crossing(prev, cur, e.axis, bound));
			}
		}
		poly = out;
	}
	return poly;
}

function crossing(a, b, axis, bound) {
	const t = (bound - a[axis]) / (b[axis] - a[axis]);
	const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	return p;
}

// Douglas-Peucker on km points, iterative so a long coast cannot overflow.
function simplify(pts, tol) {
	const n = pts.length;
	if (n < 3) return pts;
	const keep = new Uint8Array(n);
	keep[0] = 1;
	keep[n - 1] = 1;
	const stack = [[0, n - 1]];
	while (stack.length) {
		const [a, b] = stack.pop();
		if (b - a < 2) continue;
		const ax = pts[a][0];
		const ay = pts[a][1];
		const dx = pts[b][0] - ax;
		const dy = pts[b][1] - ay;
		const len = Math.hypot(dx, dy) || 1e-9;
		let worst = -1;
		let worstD = -1;
		for (let i = a + 1; i < b; i++) {
			const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
			if (d > worstD) {
				worstD = d;
				worst = i;
			}
		}
		if (worstD > tol) {
			keep[worst] = 1;
			stack.push([a, worst], [worst, b]);
		}
	}
	const out = [];
	for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]);
	return out;
}

function loadCoastKm(rangeKm) {
	// The box in lon/lat that holds the range circle, with a few km of pad so a
	// stroke at the rim is not cut by the clip before the disc clips it.
	const lonHalf = rangeKm / (KX_PER_DEG * COS0) + 3 / (KX_PER_DEG * COS0);
	const latHalf = rangeKm / KY_PER_DEG + 3 / KY_PER_DEG;
	const box = [
		[SITE[0] - lonHalf, SITE[0] + lonHalf],
		[SITE[1] - latHalf, SITE[1] + latHalf]
	];
	const path = join(
		dirname(fileURLToPath(import.meta.url)),
		'..',
		'..',
		'data',
		'ne_50m_land.geojson'
	);
	const fc = JSON.parse(readFileSync(path, 'utf8'));
	const rings = [];
	for (const feature of fc.features) {
		const geom = feature.geometry;
		if (!geom) continue;
		const polys =
			geom.type === 'Polygon'
				? [geom.coordinates]
				: geom.type === 'MultiPolygon'
					? geom.coordinates
					: [];
		for (const poly of polys) {
			for (const ring of poly) {
				if (!Array.isArray(ring) || ring.length < 4) continue;
				// Cheap reject: the ring's bbox against the box.
				let x0 = Infinity;
				let y0 = Infinity;
				let x1 = -Infinity;
				let y1 = -Infinity;
				for (const [lon, lat] of ring) {
					if (lon < x0) x0 = lon;
					if (lon > x1) x1 = lon;
					if (lat < y0) y0 = lat;
					if (lat > y1) y1 = lat;
				}
				if (x1 < box[0][0] || x0 > box[0][1] || y1 < box[1][0] || y0 > box[1][1]) continue;
				const clipped = clipRing(ring, box);
				if (clipped.length < 4) continue;
				const km = clipped.map((p) => toKm(p));
				// GeoJSON rings repeat their first point as their last; a closed
				// ring would give the simplifier a zero-length baseline.
				const n = km.length;
				if (n > 1 && km[0][0] === km[n - 1][0] && km[0][1] === km[n - 1][1]) km.pop();
				const simple = simplify(km, COAST_TOL_KM);
				if (simple.length < 3) continue;
				let area = 0;
				for (let i = 0; i < simple.length; i++) {
					const a = simple[i];
					const b = simple[(i + 1) % simple.length];
					area += a[0] * b[1] - b[0] * a[1];
				}
				if (Math.abs(area) / 2 < COAST_MIN_AREA_KM2) continue;
				rings.push(simple.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]));
			}
		}
	}
	return rings;
}

// ---------------------------------------------------------------------------
// The cue
// ---------------------------------------------------------------------------

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		fail(cue, 'the cue must be a JSON object');
	}
	const KEYS = [
		'seconds',
		'range',
		'sweep',
		'traceStart',
		't0',
		'course',
		'task',
		'target',
		'tracks',
		'sites'
	];
	const extra = Object.keys(scenario).filter((k) => !KEYS.includes(k));
	if (extra.length) {
		fail(
			cue,
			`unknown key${extra.length > 1 ? 's' : ''} ${extra.map((k) => `"${k}"`).join(', ')}` +
				`; allowed keys are ${KEYS.map((k) => `"${k}"`).join(', ')}`
		);
	}

	const num = (v, key) => {
		if (!isNum(v)) fail(cue, `"${key}" must be a number, got ${JSON.stringify(v)}`);
		return v;
	};

	const seconds = num(scenario.seconds, 'seconds');
	if (seconds <= 0) fail(cue, `"seconds" must be a positive number of seconds, got ${seconds}`);
	const range = num(scenario.range, 'range');
	if (range <= 0) fail(cue, `"range" must be a positive number of kilometres, got ${range}`);
	const sweep = num(scenario.sweep, 'sweep');
	if (sweep <= 0) fail(cue, `"sweep" must be a positive number of seconds, got ${sweep}`);
	const traceStart = num(scenario.traceStart, 'traceStart');
	if (traceStart < 0 || traceStart >= 360) {
		fail(cue, `"traceStart" must be a bearing in [0, 360), got ${traceStart}`);
	}
	const t0 = num(scenario.t0, 't0');
	if (t0 < 0) fail(cue, `"t0" must be 0 or more seconds into the tracks' courses, got ${t0}`);
	const course = num(scenario.course, 'course');
	if (course <= 0) fail(cue, `"course" must be a positive number of seconds, got ${course}`);

	if (!Array.isArray(scenario.task) || scenario.task.length !== 2 || !scenario.task.every(isNum)) {
		fail(
			cue,
			`"task" must be [from, to], two numbers of percent, got ${JSON.stringify(scenario.task)}`
		);
	}
	const [taskFrom, taskTo] = scenario.task;
	if (taskTo < taskFrom) fail(cue, `"task" must rise: ${taskTo} is below ${taskFrom}`);

	if (!isStr(scenario.target) || !scenario.target) {
		fail(
			cue,
			`"target" must be the id of one of the tracks, got ${JSON.stringify(scenario.target)}`
		);
	}

	if (!Array.isArray(scenario.tracks) || scenario.tracks.length === 0) {
		fail(cue, '"tracks" must be a non-empty array');
	}
	const tracks = scenario.tracks.map((tr, i) => {
		const where = `track ${i}`;
		if (typeof tr !== 'object' || tr === null || Array.isArray(tr)) {
			fail(cue, `${where} must be an object, got ${JSON.stringify(tr)}`);
		}
		const tKeys = ['id', 'kind', 'from', 'to'];
		const tExtra = Object.keys(tr).filter((k) => !tKeys.includes(k));
		if (tExtra.length) {
			fail(
				cue,
				`${where} has unknown key${tExtra.length > 1 ? 's' : ''} ${tExtra.map((k) => `"${k}"`).join(', ')}` +
					`; allowed keys are ${tKeys.map((k) => `"${k}"`).join(', ')}`
			);
		}
		if (!isStr(tr.id) || !tr.id) fail(cue, `${where}: "id" must be a non-empty string`);
		const kind = tr.kind === undefined ? 'ship' : tr.kind;
		if (kind !== 'ship' && kind !== 'air') {
			fail(cue, `${where}: "kind" must be "ship" or "air", got ${JSON.stringify(tr.kind)}`);
		}
		return {
			id: tr.id,
			kind,
			from: checkGeo(tr.from, cue, `${where} ("${tr.id}") "from"`),
			to: checkGeo(tr.to, cue, `${where} ("${tr.id}") "to"`)
		};
	});
	const ids = new Set();
	for (const tr of tracks) {
		if (ids.has(tr.id)) fail(cue, `the track id "${tr.id}" is used twice`);
		ids.add(tr.id);
	}
	if (!ids.has(scenario.target)) {
		fail(cue, `"target" "${scenario.target}" matches no track id`);
	}

	const sites = (scenario.sites ?? []).map((site, i) => {
		const where = `site ${i}`;
		if (typeof site !== 'object' || site === null || Array.isArray(site)) {
			fail(cue, `${where} must be an object, got ${JSON.stringify(site)}`);
		}
		const sKeys = ['id', 'kind', 'at', 'labelOffset'];
		const sExtra = Object.keys(site).filter((k) => !sKeys.includes(k));
		if (sExtra.length) {
			fail(
				cue,
				`${where} has unknown key${sExtra.length > 1 ? 's' : ''} ${sExtra.map((k) => `"${k}"`).join(', ')}` +
					`; allowed keys are ${sKeys.map((k) => `"${k}"`).join(', ')}`
			);
		}
		if (!isStr(site.id) || !site.id) fail(cue, `${where}: "id" must be a non-empty string`);
		const kind = site.kind === undefined ? 'port' : site.kind;
		const KINDS = ['port', 'yard', 'escort'];
		if (!KINDS.includes(kind)) {
			fail(
				cue,
				`${where}: "kind" must be one of ${KINDS.join(', ')}, got ${JSON.stringify(site.kind)}`
			);
		}
		let labelOffset = null;
		if (site.labelOffset !== undefined) {
			if (
				!Array.isArray(site.labelOffset) ||
				site.labelOffset.length !== 2 ||
				!site.labelOffset.every(isNum)
			) {
				fail(
					cue,
					`${where}: "labelOffset" must be [dx, dy], two numbers of px, got ${JSON.stringify(site.labelOffset)}`
				);
			}
			labelOffset = site.labelOffset;
		}
		if (ids.has(site.id)) fail(cue, `the id "${site.id}" is used by a track and a site`);
		ids.add(site.id);
		return {
			id: site.id,
			kind,
			at: checkGeo(site.at, cue, `${where} ("${site.id}") "at"`),
			labelOffset
		};
	});

	// Non-fatal remarks: contacts the radar never sees, and sites beyond the rim.
	const notes = [];
	const kmDist = (p) => Math.hypot(...toKm(p));
	for (const tr of tracks) {
		let min = Infinity;
		for (let k = 0; k <= 32; k++) {
			const u = k / 32;
			const p = [
				tr.from[0] + (tr.to[0] - tr.from[0]) * u,
				tr.from[1] + (tr.to[1] - tr.from[1]) * u
			];
			min = Math.min(min, kmDist(p));
		}
		if (min > range)
			notes.push(
				`track "${tr.id}" stays beyond the ${range} KM range the whole clip; its blip will not show`
			);
	}
	for (const site of sites) {
		const d = kmDist(site.at);
		if (d > range)
			notes.push(
				`site "${site.id}" (${d.toFixed(1)} KM) lies beyond the range ring; the disc holds it out of the picture`
			);
	}

	return {
		seconds,
		range,
		sweep,
		traceStart,
		t0,
		course,
		task: [taskFrom, taskTo],
		target: scenario.target,
		tracks,
		sites,
		coast: loadCoastKm(range),
		notes
	};
}

// Every frame of the scope carries the scope.
export function frames() {
	return null;
}
