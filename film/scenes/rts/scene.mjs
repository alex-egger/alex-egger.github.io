// The rts scene, moved from /home/seneca/Videos/site-film/tools/rts/rts.mjs: a command view
// in the manner of a strategy game. A scenario file says what stands in the yard (boundary,
// roads, gates, container blocks, a held zone, units), the chain of events over the clip
// (selection marquee, lock-on frames, routes, an ask, a move), and the furniture around it
// (caption, chain header, command bar, trace strip, foot readout). The node side here is
// rts.mjs's loadScenario, message for message; the page side draws what rts.mjs's page drew.
//
// The old tool chose its ground by flags: --transparent left it as alpha to lay over footage,
// and a scenario without a yard drew bare marks over the photograph. Here that choice is the
// contract's "auto" mode: with a shot the scene is an overlay (the transparent render), without
// one it owns the frame (the opaque render). Both old cue files work under the rule unchanged:
// the two reel cues carry no yard and were run with --transparent over their shots, and
// yard.json draws its own yard full frame.
//
//   npm run film -- part rts film/cues/rts/air-3-rail-yard.rts.json \
//     --shot reel/air/shots/air-3-rail-yard.mp4 --out /tmp/rail-yard.mp4
//   npm run film -- part rts film/cues/rts/yard.json --out /tmp/yard.mp4

export const name = 'rts';
export const mode = 'auto';

class ScenarioError extends Error {}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const no = (msg) => {
		throw new ScenarioError(`${cue}: ${msg}`);
	};

	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		no('the scenario must be a JSON object');
	}
	const s = scenario;
	const KEYS = [
		'seconds',
		'caption',
		'chain',
		'yard',
		'units',
		'selection',
		'routes',
		'ask',
		'commandBar',
		'trace',
		'readout'
	];
	const extra = Object.keys(s).filter((k) => !KEYS.includes(k));
	if (extra.length) {
		no(
			'unknown key' +
				(extra.length > 1 ? 's' : '') +
				' ' +
				extra.map((k) => '"' + k + '"').join(', ') +
				'; allowed keys are ' +
				KEYS.map((k) => '"' + k + '"').join(', ')
		);
	}

	if (typeof s.seconds !== 'number' || !Number.isFinite(s.seconds) || s.seconds <= 0) {
		no('seconds must be a positive number');
	}
	if (typeof s.caption !== 'string' || s.caption.length === 0)
		no('caption must be a non-empty string');

	const num = (v, where) => {
		if (typeof v !== 'number' || !Number.isFinite(v)) {
			no(where + ' must be a number, got ' + JSON.stringify(v));
		}
		return v;
	};
	const text = (v, where) => {
		if (typeof v !== 'string' || v.length === 0) {
			no(where + ' must be a non-empty string, got ' + JSON.stringify(v));
		}
		return v;
	};
	// Positions stand by fractions of the frame, so nothing may fall outside 0 to 1.
	const point = (v, where) => {
		if (!Array.isArray(v) || v.length !== 2) no(where + ' must be [x, y]');
		num(v[0], where + '[0]');
		num(v[1], where + '[1]');
		if (v[0] < 0 || v[0] > 1 || v[1] < 0 || v[1] > 1) {
			no(
				where +
					' = [' +
					v[0] +
					', ' +
					v[1] +
					'] is outside the frame; points are fractions of the frame, 0 to 1'
			);
		}
		return v;
	};
	const inClip = (v, where) => {
		num(v, where);
		if (v < 0 || v > s.seconds) {
			no(where + ' = ' + v + ' lies outside the clip (0 to ' + s.seconds + ' s)');
		}
		return v;
	};
	const rect = (v, where) => {
		if (!Array.isArray(v) || v.length !== 4) {
			no(where + ' must be [x0, y0, x1, y1], fractions of the frame');
		}
		v.forEach((x, i) => num(x, where + '[' + i + ']'));
		if (v.some((x) => x < 0 || x > 1)) {
			no(where + ' = [' + v.join(', ') + '] is outside the frame; fractions of the frame, 0 to 1');
		}
		if (v[0] >= v[2]) no(where + ': x1 (' + v[2] + ') must be past x0 (' + v[0] + ')');
		if (v[1] >= v[3]) no(where + ': y1 (' + v[3] + ') must be past y0 (' + v[1] + ')');
		return v;
	};
	const arr = (v, where) => {
		if (v === undefined) return [];
		if (!Array.isArray(v)) no(where + ' must be an array');
		return v;
	};
	const keys = (obj, allowed, where) => {
		const bad = Object.keys(obj).filter((k) => !allowed.includes(k));
		if (bad.length) {
			no(
				where +
					' has unknown key' +
					(bad.length > 1 ? 's' : '') +
					' ' +
					bad.map((k) => '"' + k + '"').join(', ') +
					'; allowed keys are ' +
					allowed.map((k) => '"' + k + '"').join(', ')
			);
		}
	};

	// The chain header: words and the times they light, both from the file.
	let chain = null;
	if (s.chain !== undefined) {
		keys(s.chain, ['steps', 'at'], 'chain');
		if (!Array.isArray(s.chain.steps) || s.chain.steps.length === 0) {
			no('chain.steps must be a non-empty array of words');
		}
		s.chain.steps.forEach((w, i) => text(w, 'chain.steps[' + i + ']'));
		if (!Array.isArray(s.chain.at) || s.chain.at.length !== s.chain.steps.length) {
			no('chain.at must carry one time per chain.steps entry');
		}
		const ats = s.chain.at.map((v, i) =>
			inClip(num(v, 'chain.at[' + i + ']'), 'chain.at[' + i + ']')
		);
		for (let i = 1; i < ats.length; i++) {
			if (ats[i] <= ats[i - 1]) {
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
		}
		chain = { steps: s.chain.steps.slice(), at: ats };
	}

	// The yard: its rectangle, the faint grid's pitch, the roads, the gates on the boundary,
	// the container blocks and the held zone. It is optional: without it the marks lay over
	// footage bare, so every field below is only read when the yard itself is given.
	let yard = null;
	if (s.yard !== undefined) {
		if (typeof s.yard !== 'object' || s.yard === null || Array.isArray(s.yard)) {
			no('yard must be an object with rect, gridPx, roads, gates, blocks and hold, or left out');
		}
		keys(s.yard, ['rect', 'gridPx', 'roadPx', 'roads', 'gates', 'blocks', 'hold'], 'yard');
		const yardRect = rect(s.yard.rect, 'yard.rect');
		const gridPx = num(s.yard.gridPx, 'yard.gridPx');
		if (gridPx <= 0) no('yard.gridPx must be a positive number of pixels, got ' + gridPx);
		let roadPx = 36;
		if (s.yard.roadPx !== undefined) {
			roadPx = num(s.yard.roadPx, 'yard.roadPx');
			if (roadPx <= 0) no('yard.roadPx must be a positive number of pixels, got ' + roadPx);
		}
		const roads = arr(s.yard.roads, 'yard.roads').map((r, i) => {
			const where = 'yard.roads[' + i + ']';
			keys(r, ['from', 'to'], where);
			const from = point(r.from, where + '.from');
			const to = point(r.to, where + '.to');
			if (from[0] !== to[0] && from[1] !== to[1]) {
				no(where + ' must be straight, along one axis: its from and to must share x or share y');
			}
			return { from, to };
		});
		const gates = arr(s.yard.gates, 'yard.gates').map((g, i) => {
			const where = 'yard.gates[' + i + ']';
			keys(g, ['id', 'at'], where);
			const id = text(g.id, where + '.id');
			const at = point(g.at, where + '.at');
			const eps = 1e-6;
			const onEdge =
				Math.abs(at[0] - yardRect[0]) < eps ||
				Math.abs(at[0] - yardRect[2]) < eps ||
				Math.abs(at[1] - yardRect[1]) < eps ||
				Math.abs(at[1] - yardRect[3]) < eps;
			if (!onEdge)
				no(where + '.at must sit on the yard boundary, on one of the four edges of yard.rect');
			return { id, at };
		});
		const blocks = arr(s.yard.blocks, 'yard.blocks').map((b, i) => {
			const where = 'yard.blocks[' + i + ']';
			keys(b, ['rect', 'cols', 'rows'], where);
			const r = rect(b.rect, where + '.rect');
			const cols = num(b.cols, where + '.cols');
			const rows = num(b.rows, where + '.rows');
			if (!Number.isInteger(cols) || cols < 1) {
				no(where + '.cols must be a whole number of 1 or more, got ' + JSON.stringify(b.cols));
			}
			if (!Number.isInteger(rows) || rows < 1) {
				no(where + '.rows must be a whole number of 1 or more, got ' + JSON.stringify(b.rows));
			}
			return { rect: r, cols, rows };
		});
		if (s.yard.hold === undefined || s.yard.hold === null)
			no('yard.hold is required: the restricted zone');
		keys(s.yard.hold, ['rect', 'label'], 'yard.hold');
		const hold = {
			rect: rect(s.yard.hold.rect, 'yard.hold.rect'),
			label: text(s.yard.hold.label, 'yard.hold.label')
		};
		yard = { rect: yardRect, gridPx, roadPx, roads, gates, blocks, hold };
	}

	// The units: trucks and drones standing on the roads, or riding a measured path of
	// [t, x, y] keyframes. A unit needs one source of position: at, or path.
	if (!Array.isArray(s.units) || s.units.length === 0) no('units must be a non-empty array');
	const unitIds = new Set();
	const units = s.units.map((u, i) => {
		const where = 'units[' + i + ']';
		keys(u, ['id', 'kind', 'at', 'heading', 'labelSide', 'path', 'glyph', 'lockBox'], where);
		const id = text(u.id, where + '.id');
		if (unitIds.has(id)) no(where + ': the id "' + id + '" is used twice');
		unitIds.add(id);
		if (u.kind !== 'truck' && u.kind !== 'drone') {
			no(where + '.kind must be "truck" or "drone", got ' + JSON.stringify(u.kind));
		}
		let path = null;
		if (u.path !== undefined) {
			if (!Array.isArray(u.path) || u.path.length < 2) {
				no(
					where +
						'.path must be an array of 2 or more [t, x, y] keyframes, got ' +
						JSON.stringify(u.path)
				);
			}
			const ks = u.path.map((k, j) => {
				const kw = where + '.path[' + j + ']';
				if (!Array.isArray(k) || k.length !== 3) {
					no(kw + ' must be [t, x, y]: a time in the clip and a point as fractions of the frame');
				}
				const kt = inClip(num(k[0], kw + '.t'), kw + '.t');
				const kp = point([k[1], k[2]], kw);
				return [kt, kp[0], kp[1]];
			});
			for (let j = 1; j < ks.length; j++) {
				if (ks[j][0] <= ks[j - 1][0]) {
					no(
						where +
							'.path times must rise: path[' +
							j +
							'].t = ' +
							ks[j][0] +
							' is not after path[' +
							(j - 1) +
							'].t = ' +
							ks[j - 1][0]
					);
				}
			}
			path = ks;
		}
		if (u.at === undefined && path === null) no(where + ' needs a position: give at or path');
		if (u.at !== undefined && path !== null) {
			no(where + ' has both at and path; a unit with a path is placed by the path');
		}
		const out = {
			id,
			kind: u.kind,
			at: path === null ? point(u.at, where + '.at') : null,
			heading: 0,
			labelSide: 'right',
			path,
			glyph: 'draw',
			lockBox: null
		};
		if (u.heading !== undefined) out.heading = num(u.heading, where + '.heading');
		if (u.glyph !== undefined) {
			if (u.glyph !== 'draw' && u.glyph !== 'none') {
				no(where + '.glyph must be "draw" or "none", got ' + JSON.stringify(u.glyph));
			}
			out.glyph = u.glyph;
		}
		if (u.lockBox !== undefined) {
			const b = u.lockBox;
			if (Array.isArray(b) && b.length === 2 && !Array.isArray(b[0])) {
				num(b[0], where + '.lockBox[0]');
				num(b[1], where + '.lockBox[1]');
				if (b[0] <= 0 || b[1] <= 0) {
					no(where + '.lockBox must be positive pixel sizes, got [' + b.join(', ') + ']');
				}
				out.lockBox = [b[0], b[1]];
			} else if (Array.isArray(b)) {
				// A growing lock: [t, w, h] keyframes, interpolated, clamped to the first and last.
				if (b.length < 3) {
					no(
						where +
							'.lockBox keyframes must be a list of 3 or more [t, w, h] entries, got ' +
							b.length
					);
				}
				const ks = b.map((k, j) => {
					const kw = where + '.lockBox[' + j + ']';
					if (!Array.isArray(k) || k.length !== 3) {
						no(kw + ' must be [t, w, h]: a time in the clip and a box size in pixels');
					}
					const kt = inClip(num(k[0], kw + '.t'), kw + '.t');
					num(k[1], kw + '.w');
					num(k[2], kw + '.h');
					if (k[1] <= 0 || k[2] <= 0) {
						no(kw + ' must carry positive pixel sizes, got [' + k[1] + ', ' + k[2] + ']');
					}
					return [kt, k[1], k[2]];
				});
				for (let j = 1; j < ks.length; j++) {
					if (ks[j][0] <= ks[j - 1][0]) {
						no(
							where +
								'.lockBox times must rise: lockBox[' +
								j +
								'].t = ' +
								ks[j][0] +
								' is not after lockBox[' +
								(j - 1) +
								'].t = ' +
								ks[j - 1][0]
						);
					}
				}
				out.lockBox = ks;
			} else {
				no(where + '.lockBox must be [width, height] in pixels, or a list of [t, w, h] keyframes');
			}
		}
		if (u.labelSide !== undefined) {
			if (['right', 'left', 'above', 'below'].includes(u.labelSide) === false) {
				no(
					where +
						'.labelSide must be "right", "left", "above" or "below", got ' +
						JSON.stringify(u.labelSide)
				);
			}
			out.labelSide = u.labelSide;
		}
		return out;
	});

	// The selection: the units the marquee takes, the marquee's own rectangle and times, and
	// the lock-on frames that close on them.
	let selection = null;
	if (s.selection !== undefined) {
		keys(s.selection, ['units', 'marquee', 'lock'], 'selection');
		if (!Array.isArray(s.selection.units) || s.selection.units.length === 0) {
			no('selection.units must be a non-empty array of unit ids');
		}
		const selIds = s.selection.units.map((id, i) => {
			text(id, 'selection.units[' + i + ']');
			if (!unitIds.has(id)) no('selection.units[' + i + '] "' + id + '" matches no unit');
			return id;
		});
		let marquee = null;
		if (s.selection.marquee !== undefined) {
			keys(s.selection.marquee, ['corner', 'to', 'start', 'end'], 'selection.marquee');
			const corner = point(s.selection.marquee.corner, 'selection.marquee.corner');
			const to = point(s.selection.marquee.to, 'selection.marquee.to');
			if (to[0] <= corner[0] || to[1] <= corner[1]) {
				no('selection.marquee.to must be below and to the right of selection.marquee.corner');
			}
			const start = inClip(
				num(s.selection.marquee.start, 'selection.marquee.start'),
				'selection.marquee.start'
			);
			const end = inClip(
				num(s.selection.marquee.end, 'selection.marquee.end'),
				'selection.marquee.end'
			);
			if (end <= start)
				no('selection.marquee: end (' + end + ') must be after start (' + start + ')');
			marquee = { corner, to, start, end };
		}
		let lock = null;
		if (s.selection.lock !== undefined) {
			keys(s.selection.lock, ['at', 'box'], 'selection.lock');
			const at = inClip(num(s.selection.lock.at, 'selection.lock.at'), 'selection.lock.at');
			const box = s.selection.lock.box;
			if (!Array.isArray(box) || box.length !== 2) {
				no('selection.lock.box must be [width, height] in pixels');
			}
			num(box[0], 'selection.lock.box[0]');
			num(box[1], 'selection.lock.box[1]');
			if (box[0] <= 0 || box[1] <= 0) {
				no('selection.lock.box must be positive pixel sizes, got [' + box.join(', ') + ']');
			}
			lock = { at, box: [box[0], box[1]] };
		}
		selection = { units: selIds, marquee, lock };
	}

	// The routes: polylines of waypoints, a window they draw on in, an optional time they fade
	// to the dim grey line, and an optional move that sends units along them.
	const routes = arr(s.routes, 'routes').map((r, i) => {
		const where = 'routes[' + i + ']';
		keys(r, ['id', 'points', 'draw', 'fadeAt', 'follow'], where);
		const id = text(r.id, where + '.id');
		if (!Array.isArray(r.points) || r.points.length < 2) {
			no(where + '.points must be an array of 2 or more [x, y] waypoints');
		}
		const points = r.points.map((p, k) => point(p, where + '.points[' + k + ']'));
		if (!Array.isArray(r.draw) || r.draw.length !== 2)
			no(where + '.draw must be [start, end], seconds');
		const drawA = inClip(num(r.draw[0], where + '.draw[0]'), where + '.draw[0]');
		const drawB = inClip(num(r.draw[1], where + '.draw[1]'), where + '.draw[1]');
		if (drawB <= drawA)
			no(where + ': draw end (' + drawB + ') must be after draw start (' + drawA + ')');
		let fadeAt = null;
		if (r.fadeAt !== undefined)
			fadeAt = inClip(num(r.fadeAt, where + '.fadeAt'), where + '.fadeAt');
		let follow = null;
		if (r.follow !== undefined) {
			keys(r.follow, ['at', 'units', 'speedPx'], where + '.follow');
			const at = inClip(num(r.follow.at, where + '.follow.at'), where + '.follow.at');
			if (!Array.isArray(r.follow.units) || r.follow.units.length === 0) {
				no(where + '.follow.units must be a non-empty array of unit ids');
			}
			r.follow.units.forEach((uid, k) => {
				text(uid, where + '.follow.units[' + k + ']');
				if (!unitIds.has(uid)) no(where + '.follow.units[' + k + '] "' + uid + '" matches no unit');
			});
			const speedPx = num(r.follow.speedPx, where + '.follow.speedPx');
			if (speedPx <= 0) {
				no(where + '.follow.speedPx must be a positive number of pixels a second, got ' + speedPx);
			}
			follow = { at, units: r.follow.units.slice(), speedPx };
		}
		return { id, points, draw: [drawA, drawB], fadeAt, follow };
	});

	// The ask panel: the question, the keys, the typed answer and the result line. The anchor
	// is a fixed point or the id of a unit, so the panel can keep its place beside a mover.
	let ask = null;
	if (s.ask !== undefined) {
		keys(
			s.ask,
			['at', 'anchor', 'place', 'query', 'keys', 'answer', 'result', 'typeSpeed', 'typeDelay'],
			'ask'
		);
		const at = inClip(num(s.ask.at, 'ask.at'), 'ask.at');
		let anchor;
		if (typeof s.ask.anchor === 'string') {
			if (!unitIds.has(s.ask.anchor)) no('ask.anchor "' + s.ask.anchor + '" matches no unit');
			anchor = s.ask.anchor;
		} else {
			anchor = point(s.ask.anchor, 'ask.anchor');
		}
		let place = 'right';
		if (s.ask.place !== undefined) {
			if (['right', 'left', 'above', 'below'].includes(s.ask.place) === false) {
				no(
					'ask.place must be "right", "left", "above" or "below", got ' +
						JSON.stringify(s.ask.place)
				);
			}
			place = s.ask.place;
		}
		const query = text(s.ask.query, 'ask.query');
		const askKeys = text(s.ask.keys, 'ask.keys');
		const answer = text(s.ask.answer, 'ask.answer');
		const result = text(s.ask.result, 'ask.result');
		let typeSpeed = 28;
		if (s.ask.typeSpeed !== undefined) {
			typeSpeed = num(s.ask.typeSpeed, 'ask.typeSpeed');
			if (typeSpeed <= 0) {
				no('ask.typeSpeed must be a positive number of characters a second, got ' + typeSpeed);
			}
		}
		let typeDelay = 0.45;
		if (s.ask.typeDelay !== undefined) {
			typeDelay = num(s.ask.typeDelay, 'ask.typeDelay');
			if (typeDelay < 0) no('ask.typeDelay must be 0 or more seconds, got ' + typeDelay);
		}
		ask = { at, anchor, place, query, keys: askKeys, answer, result, typeSpeed, typeDelay };
	}

	// The command bar: words along the foot, one of them current.
	let commandBar = null;
	if (s.commandBar !== undefined) {
		keys(s.commandBar, ['items', 'current'], 'commandBar');
		if (!Array.isArray(s.commandBar.items) || s.commandBar.items.length === 0) {
			no('commandBar.items must be a non-empty array of words');
		}
		s.commandBar.items.forEach((w, i) => text(w, 'commandBar.items[' + i + ']'));
		const current = text(s.commandBar.current, 'commandBar.current');
		if (!s.commandBar.items.includes(current)) {
			no('commandBar.current "' + current + '" must be one of commandBar.items');
		}
		commandBar = { items: s.commandBar.items.slice(), current };
	}

	// The trace strip: one row per unit, its steps timed against the clip, as picture.mjs keeps it.
	let trace = null;
	if (s.trace !== undefined) {
		keys(s.trace, ['x', 'y', 'width', 'order', 'rows'], 'trace');
		const tx = num(s.trace.x, 'trace.x');
		const ty = num(s.trace.y, 'trace.y');
		const tw = num(s.trace.width, 'trace.width');
		if (tx < 0 || tx > 1 || ty < 0 || ty > 1 || tw < 0 || tw > 1) {
			no('trace.x, trace.y and trace.width must be 0 to 1, as fractions of the frame');
		}
		if (tx + tw > 1)
			no('trace.x + trace.width (' + (tx + tw) + ') runs off the right of the frame');
		if (!Array.isArray(s.trace.order) || s.trace.order.length === 0) {
			no('trace.order must be a non-empty array of step names');
		}
		s.trace.order.forEach((n, i) => text(n, 'trace.order[' + i + ']'));
		if (!Array.isArray(s.trace.rows) || s.trace.rows.length === 0) {
			no('trace.rows must be a non-empty array');
		}
		const rowIds = new Set();
		const rows = s.trace.rows.map((r, i) => {
			const where = 'trace.rows[' + i + ']';
			keys(r, ['id', 'steps'], where);
			const id = text(r.id, where + '.id');
			if (rowIds.has(id)) no(where + ': the row id "' + id + '" is used twice');
			rowIds.add(id);
			if (typeof r.steps !== 'object' || r.steps === null || Array.isArray(r.steps)) {
				no(where + '.steps must be an object of step name to time');
			}
			const steps = {};
			for (const [k, v] of Object.entries(r.steps)) {
				if (k !== 'ANSWER' && !s.trace.order.includes(k)) {
					no(where + '.steps has step "' + k + '", which is not in trace.order');
				}
				steps[k] = inClip(num(v, where + '.steps.' + k), where + '.steps.' + k);
			}
			if (steps.ASK !== undefined && steps.ANSWER !== undefined && steps.ANSWER <= steps.ASK) {
				no(
					where +
						': steps.ANSWER (' +
						steps.ANSWER +
						') must be after steps.ASK (' +
						steps.ASK +
						')'
				);
			}
			return { id, steps };
		});
		trace = { x: tx, y: ty, width: tw, order: s.trace.order.slice(), rows };
	}

	// The foot readout: the counts on the left, the task figure that rises on the right.
	let readout = null;
	if (s.readout !== undefined) {
		keys(s.readout, ['units', 'held', 'task'], 'readout');
		const count = (v, where) => {
			if (!Number.isInteger(v) || v < 0) {
				no(where + ' must be a whole number of 0 or more, got ' + JSON.stringify(v));
			}
			return v;
		};
		if (!Array.isArray(s.readout.task) || s.readout.task.length !== 2) {
			no('readout.task must be [from, to], percents');
		}
		const a = num(s.readout.task[0], 'readout.task[0]');
		const b = num(s.readout.task[1], 'readout.task[1]');
		if (b < a) no('readout.task must rise: ' + b + ' is below ' + a);
		readout = {
			units: count(s.readout.units, 'readout.units'),
			held: count(s.readout.held, 'readout.held'),
			task: [a, b]
		};
	}

	return {
		seconds: s.seconds,
		caption: s.caption,
		chain,
		yard,
		units,
		selection,
		routes,
		ask,
		commandBar,
		trace,
		readout,
		notes: []
	};
}

// Every frame of the view carries its marks (the units' names and frames are on screen from
// the first one), so there is nothing to skip: frames() is null even over footage.
export function frames() {
	return null;
}
