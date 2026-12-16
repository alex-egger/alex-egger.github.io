// The rts scene's page, moved from rts.mjs's PAGE_JS and pageHtml: the ground (grid, yard,
// roads, gates, blocks, hold), the marks (units, routes, marquee, lock frames, the ask panel),
// the furniture (caption, chain header, command bar, trace strip, foot readout), and a
// render(t) that only touches styles and attributes, so every frame is a pure function of time.
//
// What the page takes from the shared library, with the old tool's pixels: F.svgEl is rts.mjs's
// own svgEl, F.div is its panel creation, F.clamp its clamp, F.esc its esc. The caption is
// F.caption and the foot readout is F.readout, both of them rts.mjs's own furniture (the readout
// through its update(t, seconds)); the scene's stylesheet cancels the halo the library bakes
// into the caption, which the old tool's page never drew: see the note on FOOTAGE below.
//
// What stays here because the library draws it differently or lacks it: the chain header (the
// library's is picture.mjs's, which sits at 36 px behind chevrons of its own and always wears
// a two-shadow halo; rts.mjs's sat at 31 px behind a heavier chevron, haloed only over
// footage), the typed ask (the library's is overlay.mjs's), the lock frames and their names,
// the routes, the marquee, the command bar, the trace strip and the yard. These are verbatim
// moves of rts.mjs.
//
// The safe area: the caption and the chain header sit 30 px and 31 px from the top, moved down
// by F.frame.top; the command bar and the readout stand on the foot, moved up by
// F.frame.bottom; the trace strip's fraction of y is laid out inside the box when the scene owns
// the frame, and moves down by F.frame.top over footage. In the frames mode every fraction the
// cue carries (the yard, the units, the routes, the marquee, the ask's anchor) is laid out
// inside the box, so the whole yard fits between the bands; over footage the marks stay on the
// real objects and do not move. The ask's panel is still kept inside the frame, as the old tool
// kept it. At 0 and 0 every one of these reduces to the old tool's own position.
'use strict';

(function () {
	const F = window.F;
	const W = F.W;
	const H = F.H;
	// Draw weights, as the brief fixes them: 3 px for frames that mark state, 2 px for hairlines
	// that carry meaning, 1 px only for the faint background grid.
	const HAIR = 2;
	const STATE_FRAME = 3;
	const GRID_W = 1;
	const PAD = 44; // the frame margin the caption, the readout and the right edge share
	const TYPE_LABEL = 26;
	const TYPE_HEAD = 22;
	// Constants of the language and the events that the scenario does not carry: route dots, the
	// lock-on ease, the fades. rts.mjs's own numbers.
	const DOT_GAP = 16; // px between the dots of a route
	const DOT_R = 2.5; // route dot radius
	const WAY_R = 4.5; // waypoint dot radius
	const REVEAL_TAIL = 14; // px of fade tail as a route dot appears
	const ROUTE_FADE = 0.5; // seconds a route takes to fade to the dim grey line
	const LOCK_EASE = 0.25; // seconds a lock-on frame takes to close on its unit, as overlay.mjs
	const MARQUEE_FADE = 0.25; // seconds the marquee takes to disappear once the locks are on
	const HATCH = 26; // px between the hold zone's hatch lines
	const CELL_INSET = 0.125; // gap around a container cell, as a share of its pitch
	// The trace strip's measures (picture.mjs's strip, scaled to the 26 px labels).
	const TRACE = {
		pad: 12,
		idCol: 56,
		gapId: 10,
		headH: 24,
		rowH: 28,
		rowGap: 6,
		segGap: 2,
		bar: 14,
		border: HAIR
	};
	const PAPER = F.PAPER;
	const LIME = F.LIME;
	const MUTED = F.MUTED;
	const INK = F.INK;
	const LIME_RGB = [223, 241, 64];
	const MUTED_RGB = [139, 144, 153];
	// The plan, the safe area and the mode are handed to the page before prep runs, so they are
	// read there, not at script load. rts.mjs's pageHtml put a footage class on its stage when
	// the scenario had no yard, to stand the furniture on a halo and a panel over a photograph,
	// but its loadScenario had already normalized the absent yard to null, and the check was
	// against undefined, so the class never fired: the tool's transparent renders, the proof
	// captures and reel D all show the bare furniture. The variant is kept here, gated by the
	// same test against the same normalized plan, dead in the same way, so the pixels are the
	// old tool's either way. In the frames mode the whole yard is laid out inside the box: every
	// y fraction runs through py(), which at 0 and 0 is the old tool's own f * H.
	let S = null;
	let FOOTAGE = false;
	let TOP = 0;
	let BOTTOM = 0;
	let INNER = H;
	let squash = false;
	function py(f) {
		return squash ? TOP + f * INNER : f * H;
	}

	function byId(id) {
		return document.getElementById(id);
	}
	function fx(v) {
		return v.toFixed(2);
	}
	function px(p) {
		return [p[0] * W, py(p[1])];
	}
	function dist(a, b) {
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		return Math.sqrt(dx * dx + dy * dy);
	}
	function rectOf(r) {
		return { x0: r[0] * W, y0: py(r[1]), x1: r[2] * W, y1: py(r[3]) };
	}
	function rgbmix(a, b, u) {
		return (
			'rgb(' +
			Math.round(a[0] + (b[0] - a[0]) * u) +
			',' +
			Math.round(a[1] + (b[1] - a[1]) * u) +
			',' +
			Math.round(a[2] + (b[2] - a[2]) * u) +
			')'
		);
	}
	// The site's own ease-in-out, cubic-bezier(0.65, 0, 0.35, 1), solved for y at x, as picture.mjs.
	const easeInOut = (function () {
		const x1 = 0.65;
		const y1 = 0;
		const x2 = 0.35;
		const y2 = 1;
		const cx = 3 * x1;
		const bx = 3 * (x2 - x1) - cx;
		const ax = 1 - cx - bx;
		const cy = 3 * y1;
		const by = 3 * (y2 - y1) - cy;
		const ay = 1 - cy - by;
		function sampleX(t) {
			return ((ax * t + bx) * t + cx) * t;
		}
		function sampleDX(t) {
			return (3 * ax * t + 2 * bx) * t + cx;
		}
		function sampleY(t) {
			return ((ay * t + by) * t + cy) * t;
		}
		return function (x) {
			let t = x;
			for (let i = 0; i < 10; i++) {
				const e = sampleX(t) - x;
				if (Math.abs(e) < 1e-6) break;
				const d = sampleDX(t);
				if (Math.abs(d) < 1e-7) break;
				t -= e / d;
			}
			return F.clamp(sampleY(t), 0, 1);
		};
	})();
	// The lock-on ease from overlay.mjs: fast, then settling.
	function easeOutCubic(x) {
		return 1 - Math.pow(1 - x, 3);
	}

	const units = [];
	const routes = [];
	const asks = [];
	const chainSteps = [];
	const traceRows = [];
	let selection = null;
	let marqueeEl = null;
	const lockEls = [];
	let movers = {}; // filled fresh by every render(t)
	let READOUT = null;

	function unitById(id) {
		for (let i = 0; i < units.length; i++) if (units[i].id === id) return units[i];
		return null;
	}

	// ---- a polyline walked by arclength -----------------------------------------

	function segAt(segs, s) {
		for (let i = 0; i < segs.length; i++) {
			const sg = segs[i];
			if (s <= sg.at + sg.len + 1e-6 || i === segs.length - 1) return sg;
		}
		return segs[segs.length - 1];
	}
	function pathPoint(segs, s) {
		const sg = segAt(segs, s);
		const u = sg.len <= 0 ? 0 : F.clamp((s - sg.at) / sg.len, 0, 1);
		return [sg.a[0] + (sg.b[0] - sg.a[0]) * u, sg.a[1] + (sg.b[1] - sg.a[1]) * u];
	}
	function pathHeading(segs, s) {
		const sg = segAt(segs, s);
		return (Math.atan2(sg.b[1] - sg.a[1], sg.b[0] - sg.a[0]) * 180) / Math.PI;
	}
	function projectLength(segs, p) {
		let best = 0;
		let bestD = Infinity;
		for (let i = 0; i < segs.length; i++) {
			const sg = segs[i];
			const dx = sg.b[0] - sg.a[0];
			const dy = sg.b[1] - sg.a[1];
			const L2 = dx * dx + dy * dy;
			const u = L2 <= 0 ? 0 : F.clamp(((p[0] - sg.a[0]) * dx + (p[1] - sg.a[1]) * dy) / L2, 0, 1);
			const d = dist(p, [sg.a[0] + dx * u, sg.a[1] + dy * u]);
			if (d < bestD) {
				bestD = d;
				best = sg.at + sg.len * u;
			}
		}
		return best;
	}

	// ---- measured paths and lock boxes: keyframes walked by linear interpolation ----

	// ks is a unit's keyframes in px, [t, x, y]; the position interpolates between keyframes and
	// clamps to the first and last.
	function pathPosAt(ks, t) {
		if (t <= ks[0][0]) return [ks[0][1], ks[0][2]];
		const n = ks.length;
		if (t >= ks[n - 1][0]) return [ks[n - 1][1], ks[n - 1][2]];
		for (let i = 1; i < n; i++) {
			if (t <= ks[i][0]) {
				const a = ks[i - 1];
				const b = ks[i];
				const f = (t - a[0]) / (b[0] - a[0]);
				return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
			}
		}
		return [ks[n - 1][1], ks[n - 1][2]];
	}
	// The way the unit faces at t: the direction of the keyframe span it is crossing, in px.
	function pathHeadingAt(ks, t) {
		let i = 1;
		while (i < ks.length - 1 && t > ks[i][0]) i++;
		const a = ks[i - 1];
		const b = ks[i];
		return (Math.atan2(b[2] - a[2], b[1] - a[1]) * 180) / Math.PI;
	}
	// A unit's lock box at t: fixed [w, h], or [t, w, h] keyframes like the paths above.
	function lockSizeAt(u, t) {
		const b = u.lockBox;
		if (!b) return null;
		if (b.length === 2) return b;
		if (t <= b[0][0]) return [b[0][1], b[0][2]];
		const n = b.length;
		if (t >= b[n - 1][0]) return [b[n - 1][1], b[n - 1][2]];
		for (let i = 1; i < n; i++) {
			if (t <= b[i][0]) {
				const a = b[i - 1];
				const k = b[i];
				const f = (t - a[0]) / (k[0] - a[0]);
				return [a[1] + (k[1] - a[1]) * f, a[2] + (k[2] - a[2]) * f];
			}
		}
		return [b[n - 1][1], b[n - 1][2]];
	}
	// Where a unit stands at t: a route it follows wins, then its measured path, then its point.
	function posOf(u, t) {
		const mv = movers[u.id];
		return mv ? mv.p : u.path ? pathPosAt(u.path, t) : u.at;
	}

	// ---- the ground: grid, boundary, roads, blocks, hold, gates ------------------

	function edgeWithGaps(dir, fixed, lo, hi, centres, half) {
		const cuts = centres
			.map((c) => [Math.max(lo, c - half), Math.min(hi, c + half)])
			.filter((iv) => iv[0] < iv[1])
			.sort((p, q) => p[0] - q[0]);
		let d = '';
		let at = lo;
		for (let i = 0; i <= cuts.length; i++) {
			const end = i < cuts.length ? cuts[i][0] : hi;
			if (end - at > 0.5) {
				d +=
					dir === 'V'
						? 'M' + fx(fixed) + ' ' + fx(at) + 'V' + fx(end)
						: 'M' + fx(at) + ' ' + fx(fixed) + 'H' + fx(end);
			}
			if (i < cuts.length) at = Math.max(at, cuts[i][1]);
		}
		return d;
	}

	function buildGround() {
		// Over footage there is no yard: nothing is drawn, the marks stand bare.
		if (!S.yard) return;
		// The faint square grid. Interior lines only, so the frame's corners stay empty for the
		// transparent render. It is the screen's own texture, square and full frame; only the
		// yard and what stands on it are laid out inside the safe area's box.
		const step = S.yard.gridPx;
		let d = '';
		for (let x = step; x < W; x += step) d += 'M' + x + ' 0V' + H;
		for (let y = step; y < H; y += step) d += 'M0 ' + y + 'H' + W;
		F.svgEl(
			'path',
			{ d: d, fill: 'none', stroke: PAPER, 'stroke-width': GRID_W, 'stroke-opacity': 0.07 },
			byId('g-grid')
		);

		const gYard = byId('g-yard');
		const roadHalf = S.yard.roadPx / 2;
		// Roads: a pair of hairlines, a road width apart.
		S.yard.roads.forEach((r) => {
			const a = px(r.from);
			const b = px(r.to);
			let dd = '';
			if (Math.abs(a[1] - b[1]) < 0.01) {
				const lo = Math.min(a[0], b[0]);
				const hi = Math.max(a[0], b[0]);
				dd += 'M' + fx(lo) + ' ' + fx(a[1] - roadHalf) + 'H' + fx(hi);
				dd += 'M' + fx(lo) + ' ' + fx(a[1] + roadHalf) + 'H' + fx(hi);
			} else {
				const lo2 = Math.min(a[1], b[1]);
				const hi2 = Math.max(a[1], b[1]);
				dd += 'M' + fx(a[0] - roadHalf) + ' ' + fx(lo2) + 'V' + fx(hi2);
				dd += 'M' + fx(a[0] + roadHalf) + ' ' + fx(lo2) + 'V' + fx(hi2);
			}
			F.svgEl(
				'path',
				{ d: dd, fill: 'none', stroke: PAPER, 'stroke-width': HAIR, 'stroke-opacity': 0.3 },
				gYard
			);
		});
		// The boundary, with a gap punched where each road crosses it.
		const half = roadHalf + 8;
		const gapsL = [];
		const gapsR = [];
		const gapsT = [];
		const gapsB = [];
		const YARD = rectOf(S.yard.rect);
		S.yard.roads.forEach((r) => {
			const a = px(r.from);
			const b = px(r.to);
			if (Math.abs(a[1] - b[1]) < 0.01) {
				const lo = Math.min(a[0], b[0]);
				const hi = Math.max(a[0], b[0]);
				if (lo <= YARD.x0 + 0.01 && hi >= YARD.x0 - 0.01) gapsL.push(a[1]);
				if (lo <= YARD.x1 + 0.01 && hi >= YARD.x1 - 0.01) gapsR.push(a[1]);
			}
			if (Math.abs(a[0] - b[0]) < 0.01) {
				const lo2 = Math.min(a[1], b[1]);
				const hi2 = Math.max(a[1], b[1]);
				if (lo2 <= YARD.y0 + 0.01 && hi2 >= YARD.y0 - 0.01) gapsT.push(a[0]);
				if (lo2 <= YARD.y1 + 0.01 && hi2 >= YARD.y1 - 0.01) gapsB.push(a[0]);
			}
		});
		const bd =
			edgeWithGaps('V', YARD.x0, YARD.y0, YARD.y1, gapsL, half) +
			edgeWithGaps('V', YARD.x1, YARD.y0, YARD.y1, gapsR, half) +
			edgeWithGaps('H', YARD.y0, YARD.x0, YARD.x1, gapsT, half) +
			edgeWithGaps('H', YARD.y1, YARD.x0, YARD.x1, gapsB, half);
		F.svgEl(
			'path',
			{ d: bd, fill: 'none', stroke: PAPER, 'stroke-width': HAIR, 'stroke-opacity': 0.55 },
			gYard
		);
		// Container blocks: an outline and its grid of cells, the cells at paper 25%.
		S.yard.blocks.forEach((bl) => {
			const r = rectOf(bl.rect);
			const cw = (r.x1 - r.x0) / bl.cols;
			const ch = (r.y1 - r.y0) / bl.rows;
			let cd = '';
			for (let c = 0; c < bl.cols; c++) {
				for (let k = 0; k < bl.rows; k++) {
					const x = r.x0 + c * cw + cw * CELL_INSET;
					const y = r.y0 + k * ch + ch * CELL_INSET;
					cd +=
						'M' +
						fx(x) +
						' ' +
						fx(y) +
						'h' +
						fx(cw * (1 - 2 * CELL_INSET)) +
						'v' +
						fx(ch * (1 - 2 * CELL_INSET)) +
						'h' +
						fx(-cw * (1 - 2 * CELL_INSET)) +
						'Z';
				}
			}
			F.svgEl('path', { d: cd, fill: PAPER, 'fill-opacity': 0.25 }, gYard);
			F.svgEl(
				'rect',
				{
					x: fx(r.x0),
					y: fx(r.y0),
					width: fx(r.x1 - r.x0),
					height: fx(r.y1 - r.y0),
					fill: 'none',
					stroke: PAPER,
					'stroke-width': HAIR,
					'stroke-opacity': 0.3
				},
				gYard
			);
		});
		// The held zone: a hatched rectangle, its hatch clipped to the rectangle.
		const hz = rectOf(S.yard.hold.rect);
		const defs = byId('defs');
		const clip = F.svgEl('clipPath', { id: 'hold-clip' }, defs);
		F.svgEl(
			'rect',
			{ x: fx(hz.x0), y: fx(hz.y0), width: fx(hz.x1 - hz.x0), height: fx(hz.y1 - hz.y0) },
			clip
		);
		const span = hz.y1 - hz.y0;
		let hd = '';
		for (let k = hz.x0 - span; k < hz.x1; k += HATCH) {
			hd += 'M' + fx(k) + ' ' + fx(hz.y0) + 'L' + fx(k + span) + ' ' + fx(hz.y1);
		}
		F.svgEl(
			'path',
			{
				d: hd,
				'clip-path': 'url(#hold-clip)',
				fill: 'none',
				stroke: PAPER,
				'stroke-width': HAIR,
				'stroke-opacity': 0.16
			},
			gYard
		);
		F.svgEl(
			'rect',
			{
				x: fx(hz.x0),
				y: fx(hz.y0),
				width: fx(hz.x1 - hz.x0),
				height: fx(hz.y1 - hz.y0),
				fill: 'none',
				stroke: PAPER,
				'stroke-width': HAIR,
				'stroke-opacity': 0.6
			},
			gYard
		);
		const holdLabel = F.svgEl(
			'text',
			{ class: 'el-label', fill: PAPER, 'dominant-baseline': 'central', 'text-anchor': 'middle' },
			gYard
		);
		holdLabel.textContent = S.yard.hold.label;
		holdLabel.setAttribute('x', fx((hz.x0 + hz.x1) / 2));
		holdLabel.setAttribute('y', fx(hz.y0 + 27));
		// Gates: named just outside the fence, beside the gap their road passes through.
		S.yard.gates.forEach((gt) => {
			const p = px(gt.at);
			const t = F.svgEl(
				'text',
				{ class: 'el-label', fill: PAPER, 'dominant-baseline': 'central' },
				gYard
			);
			t.textContent = gt.id;
			const eps = 0.5;
			if (Math.abs(p[0] - YARD.x0) < eps) {
				t.setAttribute('x', fx(YARD.x0 - 12));
				t.setAttribute('text-anchor', 'end');
				t.setAttribute('y', fx(p[1]));
			} else if (Math.abs(p[0] - YARD.x1) < eps) {
				t.setAttribute('x', fx(YARD.x1 + 12));
				t.setAttribute('text-anchor', 'start');
				t.setAttribute('y', fx(p[1]));
			} else if (Math.abs(p[1] - YARD.y0) < eps) {
				t.setAttribute('x', fx(p[0]));
				t.setAttribute('text-anchor', 'middle');
				t.setAttribute('y', fx(YARD.y0 - 12));
			} else {
				t.setAttribute('x', fx(p[0]));
				t.setAttribute('text-anchor', 'middle');
				t.setAttribute('y', fx(YARD.y1 + 12));
			}
		});
	}

	// ---- the units ---------------------------------------------------------------

	// A unit with a lock box (fixed or growing) has its name set just outside that box, so a
	// large frame around a real vehicle never covers its own name.
	function placeUnitLabel(label, p, side, lockBox) {
		const b = lockBox || [0, 0];
		if (side === 'right') {
			label.setAttribute('x', fx(p[0] + b[0] / 2 + 18));
			label.setAttribute('y', fx(p[1]));
			label.setAttribute('text-anchor', 'start');
		} else if (side === 'left') {
			label.setAttribute('x', fx(p[0] - b[0] / 2 - 18));
			label.setAttribute('y', fx(p[1]));
			label.setAttribute('text-anchor', 'end');
		} else if (side === 'above') {
			label.setAttribute('x', fx(p[0]));
			label.setAttribute('y', fx(p[1] - b[1] / 2 - 44));
			label.setAttribute('text-anchor', 'middle');
		} else {
			label.setAttribute('x', fx(p[0]));
			label.setAttribute('y', fx(p[1] + b[1] / 2 + 44));
			label.setAttribute('text-anchor', 'middle');
		}
	}

	function buildUnits() {
		S.units.forEach((u) => {
			const g = F.svgEl('g', {}, byId('g-units'));
			// A unit on a measured path stands where its path puts it at t = 0; its keyframes are
			// turned to px once, here, and render(t) only interpolates.
			const ksPx = u.path ? u.path.map((k) => [k[0], k[1] * W, py(k[2])]) : null;
			const at = ksPx ? pathPosAt(ksPx, 0) : px(u.at);
			let shape = null;
			if (u.glyph !== 'none') {
				// glyph "draw": the tool's own vehicle glyph. With "none" nothing is drawn here, the
				// unit is only a position: its lock frame and label carry it over the real vehicle.
				shape = F.svgEl('g', { transform: 'translate(' + fx(at[0]) + ' ' + fx(at[1]) + ')' }, g);
				if (u.kind === 'truck') {
					F.svgEl(
						'path',
						{ d: 'M-9 -13L9 0L-9 13', fill: 'none', stroke: PAPER, 'stroke-width': 3.5 },
						shape
					);
				} else {
					F.svgEl('path', { d: 'M0 -10L10 0L0 10L-10 0Z', fill: PAPER }, shape);
				}
			}
			const label = F.svgEl(
				'text',
				{ class: 'el-label', fill: PAPER, 'dominant-baseline': 'central' },
				g
			);
			label.textContent = u.id;
			placeUnitLabel(label, at, u.labelSide);
			units.push({
				id: u.id,
				kind: u.kind,
				at: at,
				heading: u.heading,
				side: u.labelSide,
				shape: shape,
				label: label,
				s0: 0,
				follow: null,
				path: ksPx,
				lockBox: u.lockBox
			});
		});
	}

	// ---- the routes --------------------------------------------------------------

	function buildRoutes() {
		S.routes.forEach((rt) => {
			const pts = rt.points.map(px);
			const segs = [];
			let total = 0;
			for (let i = 0; i + 1 < pts.length; i++) {
				const L = dist(pts[i], pts[i + 1]);
				segs.push({ a: pts[i], b: pts[i + 1], at: total, len: L });
				total += L;
			}
			const g = F.svgEl('g', { fill: LIME }, byId('g-routes'));
			const dots = [];
			function dot(p, r, s) {
				const c = F.svgEl('circle', { cx: fx(p[0]), cy: fx(p[1]), r: r, opacity: 0 }, g);
				dots.push({ s: s, el: c });
			}
			for (let s2 = DOT_GAP / 2; s2 < total; s2 += DOT_GAP) dot(pathPoint(segs, s2), DOT_R, s2);
			let acc = 0;
			for (let j = 0; j < pts.length; j++) {
				if (j > 0) acc += segs[j - 1].len;
				dot(pts[j], WAY_R, acc);
			}
			const node = {
				draw: rt.draw,
				fadeAt: rt.fadeAt,
				total: total,
				segs: segs,
				dots: dots,
				g: g,
				follow: rt.follow
			};
			routes.push(node);
			if (node.follow) {
				node.follow.units.forEach((uid) => {
					const u = unitById(uid);
					u.s0 = projectLength(segs, u.at);
					u.follow = node;
				});
			}
		});
	}

	// ---- the selection: marquee and lock-on frames --------------------------------

	function bracketsPath(x, y, w, h, a) {
		return (
			'M' +
			fx(x) +
			' ' +
			fx(y + a) +
			'L' +
			fx(x) +
			' ' +
			fx(y) +
			'L' +
			fx(x + a) +
			' ' +
			fx(y) +
			'M' +
			fx(x + w - a) +
			' ' +
			fx(y) +
			'L' +
			fx(x + w) +
			' ' +
			fx(y) +
			'L' +
			fx(x + w) +
			' ' +
			fx(y + a) +
			'M' +
			fx(x + w) +
			' ' +
			fx(y + h - a) +
			'L' +
			fx(x + w) +
			' ' +
			fx(y + h) +
			'L' +
			fx(x + w - a) +
			' ' +
			fx(y + h) +
			'M' +
			fx(x + a) +
			' ' +
			fx(y + h) +
			'L' +
			fx(x) +
			' ' +
			fx(y + h) +
			'L' +
			fx(x) +
			' ' +
			fx(y + h - a)
		);
	}

	function buildSelection() {
		if (!S.selection) return;
		selection = { ids: {}, units: [], marquee: S.selection.marquee, lock: S.selection.lock };
		S.selection.units.forEach((id) => {
			selection.ids[id] = true;
			selection.units.push(unitById(id));
		});
		if (selection.marquee) {
			marqueeEl = F.svgEl(
				'rect',
				{ fill: LIME, 'fill-opacity': 0.08, stroke: LIME, 'stroke-width': HAIR, opacity: 0 },
				byId('g-marquee')
			);
		}
		if (selection.lock) {
			selection.units.forEach(() => {
				lockEls.push(
					F.svgEl(
						'path',
						{ fill: 'none', stroke: LIME, 'stroke-width': STATE_FRAME, opacity: 0 },
						byId('g-locks')
					)
				);
			});
		}
	}

	// ---- the ask panel (rts.mjs's own typed ask, not the library's) -----------------

	function buildAsk() {
		if (!S.ask) return;
		const a = S.ask;
		const panel = F.div('ask', byId('panels'));
		panel.innerHTML =
			'<div><span class="q"></span> <span class="keys"></span><span class="ans"></span><span class="cur"></span></div><div class="res"></div>';
		panel.querySelector('.q').textContent = a.query + ' ';
		panel.querySelector('.keys').textContent = a.keys;
		panel.querySelector('.res').textContent = a.result;
		// The anchor is a fixed point or a unit; render(t) places the panel beside it, clamped
		// inside the frame, so it can keep its place beside a mover.
		asks.push({
			at: a.at,
			anchorUnit: typeof a.anchor === 'string' ? unitById(a.anchor) : null,
			anchorPx: typeof a.anchor === 'string' ? null : px(a.anchor),
			place: a.place,
			answer: a.answer,
			typeSpeed: a.typeSpeed,
			typeDelay: a.typeDelay,
			panel: panel,
			ans: panel.querySelector('.ans'),
			cur: panel.querySelector('.cur'),
			res: panel.querySelector('.res'),
			shown: -1
		});
	}

	// ---- the furniture: chain header, command bar, trace strip ----------------------
	// The chain header is rts.mjs's own (picture.mjs's sits elsewhere and carries its own
	// chevrons), so the markup is kept here; only the styles the library already carries for
	// .chain-step are left to it.

	function chainHtml(chain) {
		if (!chain) return '';
		const CHEVRON =
			'<svg class="chain-sep" width="14" height="18" viewBox="0 0 14 18"><path d="M2.5 2.5L11.5 9L2.5 15.5" fill="none" stroke="' +
			LIME +
			'" stroke-width="2"/></svg>';
		const parts = [];
		chain.steps.forEach((step, i) => {
			if (i > 0) parts.push(CHEVRON);
			parts.push('<span class="chain-step">' + F.esc(step) + '</span>');
		});
		// 31 px from the top, as rts.mjs sat it, moved down by the safe area.
		return (
			'<div class="chain" id="chain" style="top:' + (31 + TOP) + 'px">' + parts.join('') + '</div>'
		);
	}

	function commandBarHtml(bar) {
		if (!bar) return '';
		return (
			'<div class="cmdbar">' +
			bar.items
				.map(
					(it) => '<span' + (it === bar.current ? ' class="cur"' : '') + '>' + F.esc(it) + '</span>'
				)
				.join('') +
			'</div>'
		);
	}

	function traceHtml(tr) {
		const width = Math.round(tr.width * W);
		const left = Math.round(tr.x * W);
		// The strip's y is a fraction: inside the box when the scene owns the frame, moved down
		// by the safe area over footage.
		const top = squash ? Math.round(TOP + tr.y * INNER) : Math.round(tr.y * H) + TOP;
		const barW = width - 2 * TRACE.border - 2 * TRACE.pad - TRACE.idCol - TRACE.gapId;
		const n = tr.order.length;
		const segW = (barW - (n - 1) * TRACE.segGap) / n;
		let h =
			'<div class="trace" id="trace" style="left:' +
			left +
			'px;top:' +
			top +
			'px;width:' +
			width +
			'px">';
		h +=
			'<div class="trace-head" style="height:' +
			TRACE.headH +
			'px;margin-left:' +
			(TRACE.idCol + TRACE.gapId) +
			'px">';
		tr.order.forEach((name, i) => {
			h +=
				'<span style="left:' +
				(i * (segW + TRACE.segGap)).toFixed(2) +
				'px">' +
				F.esc(name) +
				'</span>';
		});
		h += '</div>';
		tr.rows.forEach((row, ri) => {
			h +=
				'<div class="trace-row" style="height:' +
				TRACE.rowH +
				'px;margin-top:' +
				TRACE.rowGap +
				'px">' +
				'<span class="trace-id">' +
				F.esc(row.id) +
				'</span><div class="trace-bar">';
			tr.order.forEach((name, i) => {
				h +=
					'<div class="seg" data-row="' +
					ri +
					'" data-step="' +
					F.esc(name) +
					'" style="left:' +
					(i * (segW + TRACE.segGap)).toFixed(2) +
					'px;width:' +
					segW.toFixed(2) +
					'px"><div class="fill"></div>' +
					(name === 'ASK' ? '<div class="cursor"></div>' : '') +
					'</div>';
			});
			h += '</div></div>';
		});
		return h + '</div>';
	}

	function buildFurniture() {
		if (S.chain) {
			const spans = byId('chain').querySelectorAll('.chain-step');
			for (let ci = 0; ci < spans.length; ci++) chainSteps.push(spans[ci]);
		}
		if (S.trace) {
			const segEls = byId('trace').querySelectorAll('.seg');
			for (let ti = 0; ti < S.trace.rows.length; ti++)
				traceRows.push({ steps: S.trace.rows[ti].steps, segs: [] });
			for (let si = 0; si < segEls.length; si++) {
				const segEl = segEls[si];
				traceRows[Number(segEl.getAttribute('data-row'))].segs.push({
					name: segEl.getAttribute('data-step'),
					fill: segEl.querySelector('.fill'),
					cursor: segEl.querySelector('.cursor')
				});
			}
		}
	}

	window.prep = function () {
		S = F.plan;
		// pageHtml's own test: the yard is null here once loadScenario has run, never undefined,
		// so FOOTAGE stays false and the bare furniture draws, as the old tool's did.
		FOOTAGE = S.yard === undefined;
		TOP = F.frame.top;
		BOTTOM = F.frame.bottom;
		INNER = H - TOP - BOTTOM;
		squash = F.mode === 'frames';
		const stage = F.stage;
		// The scene owns the frame in the frames mode: the ink ground is painted here, where the
		// old tool's body.opaque painted it. Over footage the ground stays transparent.
		if (F.mode === 'frames') stage.style.background = INK;

		// The scene's own stylesheet, rts.mjs's rules. The caption and the chain overrides land
		// after the library's rules for the same classes, so they settle the halo: the library
		// bakes one into both, the old tool's page had none on either (its footage halo never
		// fired), and over the ink ground the halo would be invisible anyway. Under a safe area
		// the chain header is the one exception: it then sits lower, over footage that is often
		// bright there (a crane's white housing on the quay), so it takes the site's halo, as
		// every word over footage does. At 0,0 nothing differs from the old tool.
		const chainCss = FOOTAGE
			? '.chain { text-shadow: 0 0 4px ' +
				INK +
				', 0 0 10px ' +
				INK +
				', 0 0 18px ' +
				INK +
				';' +
				' background: rgba(5, 5, 6, 0.84); padding: 6px 18px; border-radius: 4px; }'
			: TOP > 0
				? '.chain { text-shadow: ' + F.HALO + '; }'
				: '.chain { text-shadow: none; }';
		const captionCss = '.caption { text-shadow: none; }';
		// The command bar stands on the foot: 950 px from the top (940 under its footage panel),
		// moved up by the safe area's bottom band.
		const cmdbarCss = FOOTAGE
			? '.cmdbar { position: absolute; left: ' +
				(PAD - 14) +
				'px; top: ' +
				(940 - BOTTOM) +
				'px;' +
				' display: flex; gap: 44px; background: rgba(5, 5, 6, 0.72); padding: 8px 14px;' +
				" font-family: '" +
				F.FONT +
				"'; font-size: " +
				TYPE_LABEL +
				'px; font-weight: 500;' +
				' letter-spacing: 0.12em; text-transform: uppercase; }'
			: '.cmdbar { position: absolute; left: ' +
				PAD +
				'px; top: ' +
				(950 - BOTTOM) +
				'px;' +
				" display: flex; gap: 44px; font-family: '" +
				F.FONT +
				"'; font-size: " +
				TYPE_LABEL +
				'px; font-weight: 500;' +
				' letter-spacing: 0.12em; text-transform: uppercase; }';
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
#map { position: absolute; left: 0; top: 0; }
.el-label {
  font-family: '${F.FONT}'; font-size: ${TYPE_LABEL}px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase;
  paint-order: stroke fill; stroke: ${INK}; stroke-width: 4px; stroke-opacity: 0.85;
}
${chainCss}
${captionCss}
${cmdbarCss}
.cmdbar span { color: ${MUTED}; }
.cmdbar span.cur { color: ${LIME}; }
.ask {
  position: absolute; box-sizing: border-box; background: ${INK}; border: ${HAIR}px solid ${F.LINE};
  padding: 10px 14px; font-family: '${F.FONT}'; font-size: ${TYPE_LABEL}px; font-weight: 500;
  letter-spacing: 0.1em; color: ${MUTED}; white-space: nowrap; opacity: 0;
}
.ask .keys { color: ${PAPER}; }
.ask .ans { color: ${LIME}; margin-left: 0.45em; }
.ask .cur { display: inline-block; width: 0.6em; height: 1em; background: ${LIME}; margin-left: 8px; vertical-align: -0.15em; opacity: 0; }
.ask .res { color: ${LIME}; margin-top: 6px; opacity: 0; }
.trace {
  position: absolute; box-sizing: border-box; background: ${INK}; border: ${TRACE.border}px solid ${F.LINE};
  padding: ${TRACE.pad}px;
}
.trace-head { position: relative; }
.trace-head span {
  position: absolute; top: 0;
  font-family: '${F.FONT}'; font-size: ${TYPE_HEAD}px; font-weight: 500;
  letter-spacing: 0.08em; text-transform: uppercase; color: ${MUTED};
  white-space: nowrap;
}
.trace-row { display: flex; align-items: center; }
.trace-id {
  width: ${TRACE.idCol}px; flex: none;
  font-family: '${F.FONT}'; font-size: ${TYPE_LABEL}px; font-weight: 500;
  letter-spacing: 0.12em; color: ${LIME};
}
.trace-bar { position: relative; flex: 1; height: ${TRACE.bar}px; }
.trace-bar .seg { position: absolute; top: 0; height: ${TRACE.bar}px; border: ${TRACE.border}px solid rgba(255, 255, 255, 0.2); box-sizing: border-box; }
.trace-bar .fill { position: absolute; inset: ${TRACE.border}px; background: ${PAPER}; opacity: 0; }
.trace-bar .cursor { position: absolute; top: ${TRACE.border}px; bottom: ${TRACE.border}px; left: 3px; width: 7px; height: auto; background: ${INK}; opacity: 0; }
</style>`
		);

		// The stage's children in the old tool's order: the map, the panels, then the furniture.
		stage.insertAdjacentHTML(
			'afterbegin',
			`<svg id="map" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs id="defs"></defs>
  <g id="g-grid"></g>
  <g id="g-yard"></g>
  <g id="g-routes"></g>
  <g id="g-marquee"></g>
  <g id="g-units"></g>
  <g id="g-locks"></g>
</svg>`
		);
		const panels = document.createElement('div');
		panels.id = 'panels';
		stage.appendChild(panels);
		// The caption is the library's, which is rts.mjs's own caption and already sits 30 px
		// from the top, moved down by the safe area.
		F.caption(stage, S.caption);
		stage.insertAdjacentHTML('beforeend', chainHtml(S.chain));
		stage.insertAdjacentHTML('beforeend', commandBarHtml(S.commandBar));
		stage.insertAdjacentHTML('beforeend', traceHtml(S.trace));
		// The foot readout is the library's, which is rts.mjs's own and already stands on the
		// foot, moved up by the safe area. The footage panel under it never fired in the old
		// tool (see FOOTAGE), and the branch that paints it is kept dead here for the same
		// reason the class is kept.
		if (S.readout) {
			READOUT = F.readout(stage, {
				left: [
					['UNITS', S.readout.units],
					['HELD', S.readout.held]
				],
				task: S.readout.task
			});
			if (FOOTAGE) {
				READOUT.el.style.background = 'rgba(5, 5, 6, 0.72)';
				READOUT.el.style.padding = '0 ' + PAD + 'px';
				READOUT.el.style.left = '0px';
				READOUT.el.style.right = '0px';
				READOUT.el.style.textShadow = '0 0 4px ' + INK + ', 0 0 10px ' + INK + ', 0 0 18px ' + INK;
			}
		}

		buildGround();
		buildUnits();
		buildRoutes();
		buildSelection();
		buildAsk();
		buildFurniture();
		return true;
	};

	// ---- render(t): styles and attributes only, never structure ----------------------
	// rts.mjs's render, with its clamp now the shared F.clamp and its taskfig now the shared
	// readout's update. Same sums, same order, same pixels.

	window.render = function (t) {
		// The old tool called its render with the frame time at six decimals ((i / fps).toFixed(6));
		// the runner passes eight. The frames here are keyed to that six-decimal grid, so the time
		// comes back onto it before anything is drawn.
		t = Math.round(t * 1e6) / 1e6;
		// Where the movers stand: each unit a route follows rides the polyline from the arclength
		// nearest where it started, at the route's speed.
		movers = {};
		routes.forEach((rt) => {
			if (rt.follow && t >= rt.follow.at) {
				rt.follow.units.forEach((uid) => {
					const u = unitById(uid);
					const s = F.clamp(u.s0 + rt.follow.speedPx * (t - rt.follow.at), 0, rt.total);
					movers[uid] = { p: pathPoint(rt.segs, s), heading: pathHeading(rt.segs, s) };
				});
			}
		});

		// Routes: their dots appear as the draw sweeps the line's length, then the whole line can
		// fade to the dim grey from its fadeAt.
		routes.forEach((rt) => {
			const u = easeInOut(F.clamp((t - rt.draw[0]) / (rt.draw[1] - rt.draw[0]), 0, 1));
			const reach = u * rt.total;
			for (let i = 0; i < rt.dots.length; i++) {
				const dt = rt.dots[i];
				dt.el.setAttribute('opacity', F.clamp((reach - dt.s) / REVEAL_TAIL, 0, 1).toFixed(3));
			}
			if (rt.fadeAt !== null && t >= rt.fadeAt) {
				const f = F.clamp((t - rt.fadeAt) / ROUTE_FADE, 0, 1);
				rt.g.setAttribute('fill', rgbmix(LIME_RGB, MUTED_RGB, f));
				rt.g.setAttribute('fill-opacity', (1 - 0.6 * f).toFixed(3));
			} else {
				rt.g.setAttribute('fill', LIME);
				rt.g.setAttribute('fill-opacity', '1');
			}
		});

		// Units: the movers ride their route, the path units ride their keyframes, the rest hold;
		// a selected unit's id turns lime when the locks go on.
		units.forEach((u) => {
			const mv = movers[u.id];
			const p = posOf(u, t);
			const rot =
				u.kind === 'truck' ? (mv ? mv.heading : u.path ? pathHeadingAt(u.path, t) : u.heading) : 0;
			if (u.shape) {
				u.shape.setAttribute(
					'transform',
					'translate(' +
						fx(p[0]) +
						' ' +
						fx(p[1]) +
						')' +
						(u.kind === 'truck' ? ' rotate(' + rot.toFixed(2) + ')' : '')
				);
			}
			placeUnitLabel(u.label, p, u.side, lockSizeAt(u, t));
			const lit = selection && selection.lock && t >= selection.lock.at && selection.ids[u.id];
			u.label.setAttribute('fill', lit ? LIME : PAPER);
		});

		// The marquee: grows from its corner through its window, holds while the locks close, then
		// fades away.
		if (marqueeEl && selection.marquee) {
			const mq = selection.marquee;
			const uMq = F.clamp((t - mq.start) / (mq.end - mq.start), 0, 1);
			const a = px(mq.corner);
			const b = px(mq.to);
			const fadeStart = selection.lock ? selection.lock.at + LOCK_EASE + 0.05 : mq.end + 0.05;
			const vis =
				t < mq.start ? 0 : t < fadeStart ? 1 : F.clamp(1 - (t - fadeStart) / MARQUEE_FADE, 0, 1);
			marqueeEl.setAttribute('x', fx(a[0]));
			marqueeEl.setAttribute('y', fx(a[1]));
			marqueeEl.setAttribute('width', fx((b[0] - a[0]) * uMq));
			marqueeEl.setAttribute('height', fx((b[1] - a[1]) * uMq));
			marqueeEl.setAttribute('opacity', vis.toFixed(3));
		}

		// The lock-on frames: from 1.5x centred on the unit, easing out onto the box, opacity
		// riding 0.55 to 1, exactly as overlay.mjs locks on. A unit's own lockBox (fixed or
		// growing keyframes) overrides the selection's box, since a real vehicle's size on screen
		// differs per unit.
		if (selection && selection.lock) {
			const lk = selection.lock;
			selection.units.forEach((u, k) => {
				const el = lockEls[k];
				if (t < lk.at) {
					el.setAttribute('opacity', '0');
					return;
				}
				const e = easeOutCubic(F.clamp((t - lk.at) / LOCK_EASE, 0, 1));
				const c = posOf(u, t);
				const bw = lockSizeAt(u, t) || lk.box;
				const w = bw[0] * (1.5 - 0.5 * e);
				const h = bw[1] * (1.5 - 0.5 * e);
				const x = c[0] - w / 2;
				const y = c[1] - h / 2;
				const arm = F.clamp(0.12 * Math.min(w, h), 16, 36);
				el.setAttribute('d', bracketsPath(x, y, w, h, arm));
				el.setAttribute('opacity', (0.55 + 0.45 * e).toFixed(3));
			});
		}

		// The ask: the panel in beside its anchor (a moving unit or a fixed point), then the
		// answer typed on at typeSpeed, then the result line. The panel is placed after the
		// typed text is set, since the typing grows it, and clamped so it never leaves the frame.
		asks.forEach((a) => {
			a.panel.style.opacity = F.clamp((t - a.at) / 0.15, 0, 1).toFixed(3);
			const typeT = a.at + a.typeDelay;
			const done = typeT + a.answer.length / a.typeSpeed;
			const n = F.clamp(Math.floor((t - typeT) * a.typeSpeed), 0, a.answer.length);
			if (n !== a.shown) {
				a.ans.textContent = a.answer.slice(0, n);
				a.shown = n;
			}
			const p = a.anchorUnit ? posOf(a.anchorUnit, t) : a.anchorPx;
			const pw = a.panel.offsetWidth;
			const ph = a.panel.offsetHeight;
			let x;
			let y;
			if (a.place === 'left') {
				x = p[0] - 24 - pw;
				y = p[1] + 24;
			} else if (a.place === 'above') {
				x = p[0] - pw / 2;
				y = p[1] - 24 - ph;
			} else if (a.place === 'below') {
				x = p[0] - pw / 2;
				y = p[1] + 24;
			} else {
				x = p[0] + 24;
				y = p[1] + 24;
			}
			a.panel.style.left = Math.round(F.clamp(x, 8, W - pw - 8)) + 'px';
			a.panel.style.top = Math.round(F.clamp(y, 8, H - ph - 8)) + 'px';
			const resAt = done + 0.25;
			a.res.style.opacity = F.clamp((t - resAt) / 0.15, 0, 1).toFixed(3);
			const blink = (t + 0.53) % 1.06 < 0.53;
			a.cur.style.opacity = t >= typeT && t < resAt && (t < done || blink) ? '1' : '0';
		});

		// The chain header: muted until its time, lime while it is the current step, white once the
		// next one has taken over. The whole line arrives at the first time and stays.
		if (S.chain) {
			byId('chain').style.opacity = F.clamp((t - S.chain.at[0]) / 0.15, 0, 1).toFixed(3);
			for (let chi = 0; chi < chainSteps.length; chi++) {
				let cls = 'chain-step';
				if (t >= S.chain.at[chi]) {
					cls += chi === chainSteps.length - 1 || t < S.chain.at[chi + 1] ? ' cur' : ' past';
				}
				if (chainSteps[chi].className !== cls) chainSteps[chi].className = cls;
			}
		}

		// The trace strip: each segment fills at its time, the waiting row's ask segment in lime
		// with a blinking block in it, on for half of a 1.06 s cycle, as picture.mjs keeps it.
		if (S.trace) {
			const blink = (t + 0.53) % 1.06 < 0.53;
			for (let tri = 0; tri < traceRows.length; tri++) {
				const row = traceRows[tri];
				const waiting =
					row.steps.ASK !== undefined &&
					t >= row.steps.ASK &&
					(row.steps.ANSWER === undefined || t < row.steps.ANSWER);
				for (let si3 = 0; si3 < row.segs.length; si3++) {
					const sg = row.segs[si3];
					const at3 = row.steps[sg.name];
					const on = at3 !== undefined && t >= at3;
					sg.fill.style.opacity = on ? F.clamp((t - at3) / 0.15, 0, 1).toFixed(3) : '0';
					sg.fill.style.background = waiting && sg.name === 'ASK' ? LIME : PAPER;
					if (sg.cursor) sg.cursor.style.opacity = waiting && blink ? '1' : '0';
				}
			}
		}

		// The foot readout's rising figure, through the shared readout's update.
		if (READOUT) READOUT.update(t, S.seconds);
	};
})();
