// The osd scene, moved from /home/seneca/Videos/site-film/tools/osd/osd.mjs:
// a drone camera's own display over a shot, corner brackets, a centre reticle,
// a caption in square brackets, telemetry in the four corners with a counting
// timecode, and one lime track that locks onto a box. The cue file is the osd
// object osd.mjs took:
//
//     { "caption": "[ UAS 2 ]", "from": 0, "to": 3.75, "corners": true, "reticle": true,
//       "telemetry": { "alt": [1200, 1196], "gs": [96, 96], "hdg": [250, 252],
//                      "gimbal": [-54, -55], "lat": [51.6, 51.62], "lon": [2.4, 2.43],
//                      "timecode": "14:02:11:00" },
//       "track": { "from": 0.3, "to": 3.7, "box": [0.443, 0.365, 0.078, 0.08],
//                  "label": "A01 · vessel", "range": [4.9, 4.1] } }
//
// Everything but "from" and "to" is optional. Validation is osd.mjs's, message
// for message, unknown keys named too. frames(plan, ctx) is its planFrames, so
// with --keep only the frames that carry something are re-rendered.
//
//   npm run film -- part osd film/cues/osd/air-1-fpv-terminal.osd.json \
//     --shot reel/air/shots/air-1-fpv-terminal.mp4 --out /tmp/osd.mp4

export const name = 'osd';
export const mode = 'overlay';

class OsdError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string';

// A caption that names a view stands in square brackets whose brackets are
// dimmer (paper at 50%) than the words. osd.mjs's captionParts, which split the
// caption for the page once so the page only draws.
function captionParts(caption) {
	const m = /^\[\s*(.*?)\s*\]$/.exec(caption);
	return m ? { bracketed: true, inner: m[1] } : { bracketed: false, inner: caption };
}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const no = (msg) => {
		throw new OsdError(`${cue}: ${msg}`);
	};
	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		no('the osd must be a JSON object');
	}

	const KEYS = ['caption', 'from', 'to', 'corners', 'reticle', 'telemetry', 'track'];
	const extra = Object.keys(scenario).filter((k) => !KEYS.includes(k));
	if (extra.length) {
		no(
			`unknown key${extra.length > 1 ? 's' : ''} ${extra.map((k) => `"${k}"`).join(', ')};` +
				` expected one of ${KEYS.map((k) => `"${k}"`).join(', ')}`
		);
	}

	if (scenario.caption !== undefined && (!isStr(scenario.caption) || !scenario.caption)) {
		no('"caption" must be a non-empty string, got ' + JSON.stringify(scenario.caption));
	}
	if (!isNum(scenario.from)) {
		no('"from" must be a number of seconds, got ' + JSON.stringify(scenario.from));
	}
	if (!isNum(scenario.to))
		no('"to" must be a number of seconds, got ' + JSON.stringify(scenario.to));
	if (scenario.from < 0) no(`"from" (${scenario.from}) must be 0 or more`);
	if (scenario.to <= scenario.from) {
		no(`"to" (${scenario.to}) must be greater than "from" (${scenario.from})`);
	}
	// osd.mjs refused a display that outlives the shot; this scene draws over a
	// shot, so the clip's end is the shot's own.
	const clipEnd = ctx.frames / ctx.fps;
	if (scenario.to > clipEnd + 1e-9) {
		no(`"to" (${scenario.to}s) runs past the end of the clip (${clipEnd}s)`);
	}

	for (const flag of ['corners', 'reticle']) {
		if (scenario[flag] !== undefined && typeof scenario[flag] !== 'boolean') {
			no(`"${flag}" must be true or false, got ${JSON.stringify(scenario[flag])}`);
		}
	}

	let telemetry = null;
	if (scenario.telemetry !== undefined) {
		const t = scenario.telemetry;
		if (typeof t !== 'object' || t === null || Array.isArray(t)) {
			no(
				'"telemetry" must be an object with "alt", "gs", "hdg", "gimbal", "lat", "lon", "timecode"'
			);
		}
		const TKEYS = ['alt', 'gs', 'hdg', 'gimbal', 'lat', 'lon', 'timecode'];
		const tExtra = Object.keys(t).filter((k) => !TKEYS.includes(k));
		if (tExtra.length) {
			no(
				`telemetry has unknown key${tExtra.length > 1 ? 's' : ''} ${tExtra.map((k) => `"${k}"`).join(', ')};` +
					` expected one of ${TKEYS.map((k) => `"${k}"`).join(', ')}`
			);
		}
		const pair = (name) => {
			const v = t[name];
			if (v === undefined) return null;
			if (!Array.isArray(v) || v.length !== 2 || !v.every(isNum)) {
				no(`telemetry.${name} must be two numbers [start, end], got ${JSON.stringify(v)}`);
			}
			return v;
		};
		telemetry = {
			alt: pair('alt'),
			gs: pair('gs'),
			hdg: pair('hdg'),
			gimbal: pair('gimbal'),
			lat: pair('lat'),
			lon: pair('lon'),
			timecode: null
		};
		if (t.timecode !== undefined) {
			if (!isStr(t.timecode) || !/^\d{2}:\d{2}:\d{2}:\d{2}$/.test(t.timecode)) {
				no(`telemetry.timecode must be an "HH:MM:SS:FF" string, got ${JSON.stringify(t.timecode)}`);
			}
			const ff = Number(t.timecode.slice(9));
			if (ff >= ctx.fps) {
				no(
					`telemetry.timecode frame count (${ff}) must be below the clip's frame rate (${ctx.fps})`
				);
			}
			telemetry.timecode = t.timecode;
		}
	}

	let track = null;
	if (scenario.track !== undefined) {
		const src = scenario.track;
		if (typeof src !== 'object' || src === null || Array.isArray(src)) {
			no('"track" must be an object with "from", "to", "box", "label", "range"');
		}
		const TRKEYS = ['from', 'to', 'box', 'label', 'range'];
		const trExtra = Object.keys(src).filter((k) => !TRKEYS.includes(k));
		if (trExtra.length) {
			no(
				`track has unknown key${trExtra.length > 1 ? 's' : ''} ${trExtra.map((k) => `"${k}"`).join(', ')};` +
					` expected one of ${TRKEYS.map((k) => `"${k}"`).join(', ')}`
			);
		}
		if (!isNum(src.from)) {
			no('"track.from" must be a number of seconds, got ' + JSON.stringify(src.from));
		}
		if (!isNum(src.to)) no('"track.to" must be a number of seconds, got ' + JSON.stringify(src.to));
		if (src.to <= src.from) {
			no(`"track.to" (${src.to}) must be greater than "track.from" (${src.from})`);
		}
		const bound = (name, v) => {
			if (v < scenario.from - 1e-9 || v > scenario.to + 1e-9) {
				no(
					`"${name}" (${v}s) must lie inside the shot's from..to (${scenario.from}s to ${scenario.to}s)`
				);
			}
		};
		bound('track.from', src.from);
		bound('track.to', src.to);
		const box = src.box;
		if (!Array.isArray(box) || box.length !== 4 || !box.every(isNum)) {
			no(
				`"track.box" must be four numbers (x, y, w, h as fractions of the frame), got ${JSON.stringify(box)}`
			);
		}
		const [bx, by, bw, bh] = box;
		if (bx < 0 || bx > 1 || by < 0 || by > 1) no('"track.box" x/y must be fractions in [0, 1]');
		if (bw <= 0 || bw > 1 || bh <= 0 || bh > 1) no('"track.box" w/h must be fractions in (0, 1]');
		if (!isStr(src.label) || !src.label) {
			no('"track.label" must be a non-empty string, got ' + JSON.stringify(src.label));
		}
		if (!Array.isArray(src.range) || src.range.length !== 2 || !src.range.every(isNum)) {
			no(`"track.range" must be two numbers [start, end] in km, got ${JSON.stringify(src.range)}`);
		}
		track = { from: src.from, to: src.to, box, label: src.label, range: src.range };
	}

	// The plan is the spec the old pageHTML built, plus the clip's frame rate,
	// which the page needs for the counting timecode (osd.mjs baked it into the
	// page it wrote). The track's box stays fractions here; the page turns it
	// into pixels in prep.
	return {
		caption: scenario.caption !== undefined ? captionParts(scenario.caption) : null,
		from: scenario.from,
		to: scenario.to,
		corners: scenario.corners === true,
		reticle: scenario.reticle === true,
		telemetry,
		track,
		fps: ctx.fps
	};
}

// Frames that carry any overlay: the static elements live from `from` until
// `to` (the fade is inside that span); the track lives from track.from until
// track.to. This is osd.mjs's planFrames; the runs it also built for ffmpeg's
// enable expression now come from the runner.
export function frames(plan, ctx) {
	const t = plan.telemetry;
	const teleAny = Boolean(
		t && (t.alt || t.gs || t.hdg || t.gimbal || t.lat || t.lon || t.timecode)
	);
	const staticOn = Boolean(plan.corners || plan.reticle || plan.caption !== null || teleAny);
	const indices = [];
	for (let i = 0; i < ctx.frames; i++) {
		const time = i / ctx.fps;
		const on =
			(staticOn && time >= plan.from - 1e-9 && time < plan.to - 1e-9) ||
			(plan.track !== null && time >= plan.track.from - 1e-9 && time < plan.track.to - 1e-9);
		if (on) indices.push(i);
	}
	return indices;
}
