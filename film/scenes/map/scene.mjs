// The map scene, moved from /home/seneca/Videos/site-film/tools/map/map.mjs with
// its coastline loader coast.mjs (kept beside this file): a radar's chart of a
// coast on the site's ink. The node side validates the cue the way map.mjs did,
// message for message, and loads the land polygons, which are clipped to the
// window here and travel to the page as longitude and latitude, because the
// projection is chosen from the safe area and only the page knows it.
//
// Over the old tool this scene adds five optional keys, every default the old
// pixels: `land` fills the land so the sea reads as sea, `range` draws the ring
// of the radar's reach in kilometres, `lanes` draws the shipping lanes as
// dotted lines, `sweep.start` sets the bearing the sweep turns from, and `fit`
// fits the whole window inside the chart's box under a safe area. `target.at`
// may now be left out when there is a sweep: the lock then falls where the
// sweep passes the target, and a `sweep.start` left out with a `target.at`
// given is computed so the pass lands on that time. With none of the new keys
// present the chart is the old tool's, frame for frame, which the proof in
// film/README.md, "How a port is verified", checks by hash.
//
//   npm run film -- part map film/cues/map/coast.json --still 1.5 coast.png

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCoast } from './coast.mjs';

export const name = 'map';
export const mode = 'frames';

// Natural Earth's 1:50m land, public domain, 1.6 MB: the one copy in film/data/,
// which the scope reads too. It is map data, not footage, so it belongs in the
// repository.
const COAST_FILE = join(
	dirname(fileURLToPath(import.meta.url)),
	'..',
	'..',
	'data',
	'ne_50m_land.geojson'
);

class CueError extends Error {}

// The site's ease-in-out, cubic-bezier(0.65, 0, 0.35, 1), solved for y at x:
// the same solver the page runs, so a track position computed here is the
// position the frame will draw.
function easeInOut(x) {
	const x1 = 0.65,
		y1 = 0,
		x2 = 0.35,
		y2 = 1;
	const cx = 3 * x1,
		bx = 3 * (x2 - x1) - cx,
		ax = 1 - cx - bx;
	const cy = 3 * y1,
		by = 3 * (y2 - y1) - cy,
		ay = 1 - cy - by;
	const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
	const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
	const sampleY = (t) => ((ay * t + by) * t + cy) * t;
	let t = x;
	for (let i = 0; i < 10; i++) {
		const e = sampleX(t) - x;
		if (Math.abs(e) < 1e-6) break;
		const d = sampleDX(t);
		if (Math.abs(d) < 1e-7) break;
		t -= e / d;
	}
	return Math.min(Math.max(sampleY(t), 0), 1);
}

// A bearing in degrees clockwise from north, from one geographic point to
// another. The screen bearing works out the same at any scale: the projection
// multiplies both easting and northing by the one factor, so it cancels.
function bearingDeg(from, to, cosMid) {
	const dLon = (to[0] - from[0]) * cosMid;
	const dLat = to[1] - from[1];
	return ((((Math.atan2(dLon, dLat) * 180) / Math.PI) % 360) + 360) % 360;
}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const s = scenario;
	const no = (msg) => {
		throw new CueError(`${cue}: ${msg}`);
	};

	if (typeof s !== 'object' || s === null || Array.isArray(s))
		no('the scenario must be a JSON object');
	const KEYS = [
		'seconds',
		'window',
		'caption',
		'graticule',
		'sites',
		'areas',
		'sweep',
		'tracks',
		'target',
		'effectors',
		'chain',
		'readout',
		'labels',
		'collapseRadius',
		'land',
		'range',
		'lanes',
		'fit'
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
	const inClip = (v, where) => {
		num(v, where);
		if (v < 0 || v > s.seconds)
			no(where + ' = ' + v + ' lies outside the clip (0 to ' + s.seconds + ' s)');
		return v;
	};
	const colour = (v, where) => {
		text(v, where);
		return v;
	};

	// The window: the piece of the world the chart shows. Longitude and latitude
	// each as [min, max], min below max.
	if (!s.window || typeof s.window !== 'object' || Array.isArray(s.window))
		no('window must be an object with "lon" and "lat"');
	keys(s.window, ['lon', 'lat'], 'window');
	const span = (v, where, lo, hi, name) => {
		if (!Array.isArray(v) || v.length !== 2)
			no(where + ' must be [' + name + 'min, ' + name + 'max]');
		num(v[0], where + '[0]');
		num(v[1], where + '[1]');
		if (v[0] < lo || v[0] > hi || v[1] < lo || v[1] > hi)
			no(where + ' = [' + v[0] + ', ' + v[1] + '] lies outside ' + name + ' ' + lo + ' to ' + hi);
		if (v[0] >= v[1]) no(where + ' must rise: [' + v[0] + ', ' + v[1] + '] has no span');
		return v;
	};
	const win = {
		lon: span(s.window.lon, 'window.lon', -180, 180, 'longitude '),
		lat: span(s.window.lat, 'window.lat', -90, 90, 'latitude ')
	};
	// A geographic point, inside the window.
	const geo = (v, where) => {
		if (!Array.isArray(v) || v.length !== 2) no(where + ' must be [lon, lat]');
		num(v[0], where + '[0]');
		num(v[1], where + '[1]');
		if (v[0] < win.lon[0] || v[0] > win.lon[1] || v[1] < win.lat[0] || v[1] > win.lat[1])
			no(
				where +
					' = [' +
					v[0] +
					', ' +
					v[1] +
					'] lies outside the window (lon ' +
					win.lon[0] +
					' to ' +
					win.lon[1] +
					', lat ' +
					win.lat[0] +
					' to ' +
					win.lat[1] +
					')'
			);
		return v;
	};

	if (s.caption !== undefined && (typeof s.caption !== 'string' || s.caption.length === 0))
		no('caption must be a non-empty string');

	let graticule = null;
	if (s.graticule !== undefined) {
		if (typeof s.graticule !== 'object' || s.graticule === null || Array.isArray(s.graticule))
			no('graticule must be an object');
		keys(s.graticule, ['step'], 'graticule');
		const step = num(s.graticule.step, 'graticule.step');
		if (step <= 0) no('graticule.step must be a positive number of degrees, got ' + step);
		graticule = { step };
	}

	if (s.land !== undefined) {
		if (typeof s.land !== 'object' || s.land === null || Array.isArray(s.land))
			no('land must be an object with "fill" and "stroke"');
		keys(s.land, ['fill', 'stroke'], 'land');
		if (s.land.fill !== undefined) colour(s.land.fill, 'land.fill');
		if (s.land.stroke !== undefined) colour(s.land.stroke, 'land.stroke');
	}

	if (s.fit !== undefined && typeof s.fit !== 'boolean')
		no('fit must be true or false, got ' + JSON.stringify(s.fit));

	const ids = new Set();
	const claim = (id, where) => {
		if (ids.has(id)) no(where + ': the id "' + id + '" is used twice');
		ids.add(id);
	};

	const KINDS = ['radar', 'port', 'yard'];
	const sites = arr(s.sites, 'sites').map((site, i) => {
		const where = 'sites[' + i + ']';
		if (typeof site !== 'object' || site === null || Array.isArray(site))
			no(where + ' must be an object');
		keys(site, ['id', 'at', 'kind', 'labelDx', 'labelDy'], where);
		const id = text(site.id, where + '.id');
		claim(id, where);
		const kind = site.kind === undefined ? 'radar' : site.kind;
		if (!KINDS.includes(kind))
			no(where + '.kind must be one of ' + KINDS.join(', ') + ', got ' + JSON.stringify(site.kind));
		return {
			id,
			at: geo(site.at, where + '.at'),
			kind,
			labelDx: site.labelDx === undefined ? 12 : num(site.labelDx, where + '.labelDx'),
			labelDy: site.labelDy === undefined ? 0 : num(site.labelDy, where + '.labelDy')
		};
	});

	const areas = arr(s.areas, 'areas').map((area, i) => {
		const where = 'areas[' + i + ']';
		if (typeof area !== 'object' || area === null || Array.isArray(area))
			no(where + ' must be an object');
		keys(area, ['label', 'box'], where);
		const label = text(area.label, where + '.label');
		if (!Array.isArray(area.box) || area.box.length !== 2)
			no(where + '.box must be [[lon, lat], [lon, lat]], two opposite corners');
		const a = geo(area.box[0], where + '.box[0]');
		const b = geo(area.box[1], where + '.box[1]');
		return {
			label,
			box: [
				[Math.min(a[0], b[0]), Math.min(a[1], b[1])],
				[Math.max(a[0], b[0]), Math.max(a[1], b[1])]
			]
		};
	});

	const lanes = arr(s.lanes, 'lanes').map((lane, i) => {
		const where = 'lanes[' + i + ']';
		if (typeof lane !== 'object' || lane === null || Array.isArray(lane))
			no(where + ' must be an object');
		keys(lane, ['points', 'label'], where);
		const label = text(lane.label, where + '.label');
		if (!Array.isArray(lane.points) || lane.points.length < 2)
			no(where + '.points must be [[lon, lat], and on, two points or more');
		const points = lane.points.map((p, j) => geo(p, where + '.points[' + j + ']'));
		return { label, points };
	});

	let sweep = null;
	if (s.sweep !== undefined) {
		if (typeof s.sweep !== 'object' || s.sweep === null || Array.isArray(s.sweep))
			no('sweep must be an object');
		keys(s.sweep, ['site', 'radius', 'period', 'start'], 'sweep');
		const site = text(s.sweep.site, 'sweep.site');
		if (!sites.some((st) => st.id === site && st.kind === 'radar'))
			no('sweep.site "' + site + '" matches no site of kind "radar"');
		const radius = num(s.sweep.radius, 'sweep.radius');
		if (radius <= 0) no('sweep.radius must be a positive number of frame px, got ' + radius);
		const period = num(s.sweep.period, 'sweep.period');
		if (period <= 0) no('sweep.period must be a positive number of seconds, got ' + period);
		sweep = { site, radius, period };
		if (s.sweep.start !== undefined) {
			const start = num(s.sweep.start, 'sweep.start');
			// Any bearing is allowed; it is folded into 0 to 360 here, so the
			// page turns from the same place whatever the cue wrote.
			sweep.start = ((start % 360) + 360) % 360;
		}
	}

	let range = null;
	if (s.range !== undefined) {
		if (typeof s.range !== 'object' || s.range === null || Array.isArray(s.range))
			no('range must be an object with "site" and "km"');
		keys(s.range, ['site', 'km'], 'range');
		const site = text(s.range.site, 'range.site');
		if (!sites.some((st) => st.id === site && st.kind === 'radar'))
			no('range.site "' + site + '" matches no site of kind "radar"');
		const km = num(s.range.km, 'range.km');
		if (km <= 0) no('range.km must be a positive number of kilometres, got ' + km);
		range = { site, km };
	}

	const tracks = arr(s.tracks, 'tracks').map((tr, i) => {
		const where = 'tracks[' + i + ']';
		if (typeof tr !== 'object' || tr === null || Array.isArray(tr))
			no(where + ' must be an object');
		keys(tr, ['id', 'kind', 'from', 'to', 'start', 'end'], where);
		const id = text(tr.id, where + '.id');
		claim(id, where);
		const kind = tr.kind === undefined ? 'ship' : tr.kind;
		if (kind !== 'ship' && kind !== 'air')
			no(where + '.kind must be "ship" or "air", got ' + JSON.stringify(tr.kind));
		const start = inClip(num(tr.start, where + '.start'), where + '.start');
		const end = inClip(num(tr.end, where + '.end'), where + '.end');
		if (end <= start) no(where + ': end (' + end + ') must be after start (' + start + ')');
		return {
			id,
			kind,
			from: geo(tr.from, where + '.from'),
			to: geo(tr.to, where + '.to'),
			start,
			end
		};
	});

	let target = null;
	if (s.target !== undefined) {
		if (typeof s.target !== 'object' || s.target === null || Array.isArray(s.target))
			no('target must be an object');
		keys(s.target, ['track', 'at', 'range', 'label'], 'target');
		const track = text(s.target.track, 'target.track');
		if (!tracks.some((t) => t.id === track)) no('target.track "' + track + '" matches no track id');
		if (!Array.isArray(s.target.range) || s.target.range.length !== 2)
			no('target.range must be [from, to], two numbers of kilometres');
		const r0 = num(s.target.range[0], 'target.range[0]');
		const r1 = num(s.target.range[1], 'target.range[1]');
		target = {
			track,
			at:
				s.target.at === undefined ? undefined : inClip(num(s.target.at, 'target.at'), 'target.at'),
			range: [r0, r1],
			label: s.target.label === undefined ? track : text(s.target.label, 'target.label')
		};
	}

	const effectors = arr(s.effectors, 'effectors').map((ef, i) => {
		const where = 'effectors[' + i + ']';
		if (typeof ef !== 'object' || ef === null || Array.isArray(ef))
			no(where + ' must be an object');
		keys(ef, ['id', 'at', 'ask', 'labelDx', 'labelDy'], where);
		const id = text(ef.id, where + '.id');
		claim(id, where);
		const eff = {
			id,
			at: geo(ef.at, where + '.at'),
			labelDx: ef.labelDx === undefined ? 14 : num(ef.labelDx, where + '.labelDx'),
			labelDy: ef.labelDy === undefined ? 0 : num(ef.labelDy, where + '.labelDy'),
			ask: null
		};
		if (ef.ask !== undefined && ef.ask !== null) {
			if (typeof ef.ask !== 'object' || ef.ask === null || Array.isArray(ef.ask))
				no(where + '.ask must be an object');
			keys(ef.ask, ['at', 'prompt', 'answer', 'result', 'side'], where + '.ask');
			const SIDES = ['above', 'below', 'left', 'right'];
			const side = ef.ask.side === undefined ? 'below' : ef.ask.side;
			if (!SIDES.includes(side))
				no(
					where +
						'.ask.side must be one of ' +
						SIDES.join(', ') +
						', got ' +
						JSON.stringify(ef.ask.side)
				);
			eff.ask = {
				at: inClip(num(ef.ask.at, where + '.ask.at'), where + '.ask.at'),
				prompt:
					ef.ask.prompt === undefined ? 'run? [y/N]' : text(ef.ask.prompt, where + '.ask.prompt'),
				answer: text(ef.ask.answer, where + '.ask.answer'),
				result: text(ef.ask.result, where + '.ask.result'),
				side
			};
		}
		return eff;
	});

	let chain = null;
	if (s.chain !== undefined) {
		if (typeof s.chain !== 'object' || s.chain === null || Array.isArray(s.chain))
			no('chain must be an object');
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

	let readout = null;
	if (s.readout !== undefined) {
		if (typeof s.readout !== 'object' || s.readout === null || Array.isArray(s.readout))
			no('readout must be an object');
		keys(s.readout, ['tracks', 'sensors', 'effectors', 'task'], 'readout');
		const count = (v, where) => {
			if (!Number.isInteger(v) || v < 0)
				no(where + ' must be a whole number of 0 or more, got ' + JSON.stringify(v));
			return v;
		};
		if (!Array.isArray(s.readout.task) || s.readout.task.length !== 2)
			no('readout.task must be [from, to], two numbers of percent');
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

	let labels = 'collapse';
	if (s.labels !== undefined) {
		if (s.labels !== 'each' && s.labels !== 'collapse') no('labels must be "each" or "collapse"');
		labels = s.labels;
	}
	let collapseRadius = 34;
	if (s.collapseRadius !== undefined) {
		num(s.collapseRadius, 'collapseRadius');
		if (s.collapseRadius <= 0)
			no('collapseRadius must be a positive number of frame px, got ' + s.collapseRadius);
		collapseRadius = s.collapseRadius;
	}

	// The coast: rings of longitude and latitude, clipped to the window. The
	// projection they meet on the page is chosen from the safe area.
	const coast = loadCoast({ geojsonPath: COAST_FILE, window: win });
	const notes = [];
	if (coast.source === 'fictional')
		notes.push(
			'no Natural Earth land file at ' + COAST_FILE + '; drawing a fictional coastline instead'
		);

	// Where the sweep and the lock meet. The beam bears sweep.start plus a turn
	// per period, clockwise from north; the lock falls where the beam crosses
	// the target. The target moves, so the crossing is walked forward twice from
	// zero: a track covers a small fraction of the dial in a period, so two
	// walks land on it. When the cue gives target.at and no sweep.start, the
	// start bearing is solved so the pass falls on that time exactly, but only
	// for the scene's newer kind of cue, one of land, range, lanes or fit
	// present: an old scenario must keep the old phase, starting at north,
	// because the port's proof is the old tool's pixels, frame for frame, and
	// every default is the old pixels. An old scenario that names no start gets
	// the pass time as a note instead, so the mismatch is on the record.
	const land = s.land;
	const fit = s.fit === true;
	const coherent = !!(land || s.range || s.lanes || fit);
	if (target && target.at === undefined && !sweep) no('target.at must be a number, got undefined');
	if (sweep && target) {
		const cosMid = Math.cos((((win.lat[0] + win.lat[1]) / 2) * Math.PI) / 180);
		const site = sites.find((st) => st.id === sweep.site);
		const tr = tracks.find((t) => t.id === target.track);
		const posAt = (t) => {
			if (t <= tr.start) return tr.from;
			if (t >= tr.end) return tr.to;
			const u = easeInOut((t - tr.start) / (tr.end - tr.start));
			return [tr.from[0] + (tr.to[0] - tr.from[0]) * u, tr.from[1] + (tr.to[1] - tr.from[1]) * u];
		};
		const passAfter = (startBearing, guess) => {
			let tp = guess;
			for (let k = 0; k < 3; k++) {
				const b = bearingDeg(site.at, posAt(tp), cosMid);
				tp = (((((b - startBearing) % 360) + 360) % 360) / 360) * sweep.period;
			}
			return tp;
		};
		if (target.at === undefined) {
			const start = sweep.start === undefined ? 0 : sweep.start;
			target.at = passAfter(start, 0);
			notes.push(
				'the sweep first passes ' +
					target.track +
					' at ' +
					target.at.toFixed(2) +
					' s; the target locks there'
			);
		} else if (sweep.start === undefined && coherent) {
			const p = posAt(target.at);
			const b = bearingDeg(site.at, p, cosMid);
			sweep.start = (((b - (target.at / sweep.period) * 360) % 360) + 360) % 360;
			notes.push(
				'sweep starts at bearing ' +
					sweep.start.toFixed(1) +
					' degrees so the sweep passes ' +
					target.track +
					' at ' +
					target.at.toFixed(2) +
					' s'
			);
		} else if (sweep.start === undefined) {
			const tp = passAfter(0, 0);
			notes.push(
				'the sweep passes ' +
					target.track +
					' at ' +
					tp.toFixed(2) +
					' s from north; the lock stays at ' +
					target.at.toFixed(2) +
					' s'
			);
		} else {
			const tp = passAfter(sweep.start, 0);
			notes.push(
				'sweep starts at ' +
					sweep.start.toFixed(1) +
					' degrees and passes ' +
					target.track +
					' at ' +
					tp.toFixed(2) +
					' s'
			);
		}
	}

	return {
		seconds: s.seconds,
		window: win,
		caption: s.caption,
		graticule,
		sites,
		areas,
		sweep,
		tracks,
		target,
		effectors,
		chain,
		readout,
		labels,
		collapseRadius,
		land: land ? { fill: land.fill, stroke: land.stroke } : null,
		range,
		lanes,
		fit,
		fps: ctx.fps,
		coast: { rings: coast.rings, tol: coast.tol, fictional: coast.source === 'fictional' },
		notes
	};
}

// Every frame of the chart carries the chart, so there is nothing to skip.
export function frames() {
	return null;
}
