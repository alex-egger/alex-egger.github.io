// The picture scene's page, moved from picture.mjs's PAGE_JS: the plate, the sweep, and a
// render(t) that places every mark from its own time, so any frame is reproducible from
// its own time and nothing animates on its own. The plan arrives on F.plan before prep
// runs; prep builds the DOM once and measures the labels with the real font, as
// picture.mjs's prepare() measured them after the fonts were loaded.
//
// What the shared library carries, this file takes from it: F.svgEl and F.div are
// picture.mjs's own element creation, F.clamp is its clamp, F.esc is its escaping, the
// chain header is F.chain (the library took it from this very tool, pixels and timings
// included), and the caption and the foot readout are F.caption and F.readout restyled
// here to picture.mjs's own numbers, which are not rts.mjs's: left 56 px not 44, top
// 36 px not 30, 26 px type not 28, no halo on the caption; 56 px margins, 54 px tall, a
// 1 px hairline and 24 px type on the readout. The muted grey is picture.mjs's own
// #8a8f98, a shade different from the library's #8b9099, and it is kept wherever
// picture.mjs used it: the chain's waiting steps, the readout, the ask panels and the
// trace heads. What the library lacks (the plate, the tracks, sensors, effectors, links,
// the target, the ask as picture.mjs drew it, the trace strip, the SVG grain, the label
// declutter) stays here as a verbatim move.
'use strict';

(function () {
	const F = window.F;

	// picture.mjs's own muted grey, and the sizes it drew at, on the 1080 design grid.
	const MUTED = '#8a8f98';
	const PAD = 56; // the frame margin the caption and the readout share
	const TYPE = {
		label: 24,
		caption: 26,
		readout: 24,
		ask: 24,
		chain: 26,
		traceHead: 16,
		traceId: 22
	};
	const TRACE = { pad: 16, idCol: 70, gapId: 10, headH: 24, rowH: 32, rowGap: 8, segGap: 2 };
	const HUD = 1.6;
	const GAP = HUD * 10; // a track's name stands this far from its dot
	const PITCH = TYPE.label + 2; // and steps this far when it has to move a line
	const SWEEP_PERIOD = 4; // seconds a turn, against the site's 26
	const TAIL_N = 7; // segments in a track's tail
	const TAIL_STEP = 0.03; // seconds each segment reaches back
	// The plate's box: the outer ring's share of the frame height, measured in the plate's
	// own coordinate box with its 268 unit outer contour, as on the site.
	const RING_SHARE = 0.78;
	const PLATE_UNITS = 600;
	const RING_OUTER = 268;

	const byId = (id) => document.getElementById(id);

	// The plate's box and what hangs off it, set in prep: the plate may have to fit the
	// content box a safe area leaves, so its numbers are not constants here.
	let plate = null;
	let plateRight = 0;
	let centre = null;
	let panelsEl = null;
	let sweepEl = null; // the plate's sweep, when the scenario keeps one
	let chainObj = null;
	let readoutObj = null;

	const nodes = {}; // every element a link can name, by id
	const tracks = [];
	const statics = []; // sensors, effectors and the target
	const links = [];
	const asks = [];
	const traceRows = []; // the trace strip's rows: their step times and segment elements

	// The site's own ease-in-out, cubic-bezier(0.65, 0, 0.35, 1), solved for y at x.
	const easeInOut = (function () {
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

	function toPx(f) {
		return [plate.left + f[0] * plate.size, plate.top + f[1] * plate.size];
	}
	function quad(p0, cp, p1, u) {
		const ax = p0[0] + (cp[0] - p0[0]) * u,
			ay = p0[1] + (cp[1] - p0[1]) * u;
		const bx = cp[0] + (p1[0] - cp[0]) * u,
			by = cp[1] + (p1[1] - cp[1]) * u;
		return [ax + (bx - ax) * u, ay + (by - ay) * u];
	}
	function bearingOf(p) {
		const deg = (Math.atan2(p[0] - centre[0], centre[1] - p[1]) * 180) / Math.PI;
		return (deg + 360) % 360;
	}
	// What the sweep lights: full just behind its leading edge, out to nothing eighty degrees
	// back, the reach the plate's own long wedge is drawn with.
	function glow(t, bearing) {
		const sweep = ((t / SWEEP_PERIOD) * 360) % 360;
		const d = (sweep - bearing + 360) % 360;
		const g = d < 80 ? 1 - d / 80 : 0;
		return g * g * (3 - 2 * g);
	}

	function trackPos(node, t) {
		if (t <= node.start) return node.from;
		if (t >= node.end) return node.to;
		return quad(node.from, node.cp, node.to, easeInOut((t - node.start) / (node.end - node.start)));
	}
	function nodePos(node, t) {
		return node.kind === 'track' ? trackPos(node, t) : node.at;
	}

	// A label sits to the right of its mark, or to the left when it would cross the plate's edge.
	function labelBox(node, p, gap, dy) {
		const right = p[0] + gap + node.labelW <= plateRight - 8;
		const x0 = right ? p[0] + gap : p[0] - gap - node.labelW;
		return { x0, x1: x0 + node.labelW, y: p[1] + dy };
	}

	// Label widths, measured once per distinct string: a collapsed name like "A01 +23" repeats
	// across frames, and the side rule wants its width every frame.
	const labelWidths = {};
	function labelWidth(text, el) {
		if (labelWidths[text] !== undefined) return labelWidths[text];
		const w = el.getComputedTextLength();
		labelWidths[text] = w;
		return w;
	}

	function placeLabel(node, p, gap, dy) {
		const box = labelBox(node, p, gap, dy);
		node.label.setAttribute('x', box.x0);
		node.label.setAttribute('text-anchor', 'start');
		node.label.setAttribute('y', box.y);
	}

	function collides(box, placed) {
		for (let i = 0; i < placed.length; i++) {
			const o = placed[i];
			if (box.x0 < o.x1 + 2 && o.x0 < box.x1 + 2 && Math.abs(box.y - o.y) < PITCH) return true;
		}
		return false;
	}

	function inPlateY(y) {
		return y > plate.top + 8 && y < plate.top + plate.size - 8;
	}

	// When a swarm gathers, its labels would write over one another. Each track label keeps
	// its place unless something stands in it, then steps a line up or down until it is
	// clear. The walk is greedy in a fixed order, so the same moment always lays out the
	// same way.
	function declutter(node, p, gap, placed) {
		if (!collides(labelBox(node, p, gap, 0), placed)) return 0;
		for (let k = 1; k <= 9; k++) {
			if (!collides(labelBox(node, p, gap, -PITCH * k), placed) && inPlateY(p[1] - PITCH * k))
				return -PITCH * k;
			if (!collides(labelBox(node, p, gap, PITCH * k), placed) && inPlateY(p[1] + PITCH * k))
				return PITCH * k;
		}
		return 0;
	}

	function buildTrack(tr) {
		const g = F.svgEl('g', {}, byId('g-tracks'));
		const tails = [];
		for (let k = 0; k < TAIL_N; k++) {
			tails.push(
				F.svgEl(
					'path',
					{ fill: 'none', stroke: '#ffffff', 'stroke-width': HUD * 1.4, 'stroke-opacity': 0 },
					g
				)
			);
		}
		const dot = F.svgEl('circle', { r: HUD * 3.2, fill: '#ffffff' }, g);
		const label = F.svgEl('text', { class: 'el-label', 'dominant-baseline': 'central' }, g);
		label.textContent = tr.id;
		const from = toPx(tr.from),
			to = toPx(tr.to);
		// The gathering curve: its control point stands a fifth of the way out sideways,
		// alternating left and right by index, so a group bends rather than runs in straight
		// lines.
		const d = [to[0] - from[0], to[1] - from[1]];
		const side = tracks.length % 2 === 0 ? 1 : -1;
		const cp = [
			(from[0] + to[0]) / 2 - d[1] * 0.2 * side,
			(from[1] + to[1]) / 2 + d[0] * 0.2 * side
		];
		const node = {
			kind: 'track',
			id: tr.id,
			from,
			to,
			cp,
			start: tr.start,
			end: tr.end,
			dot,
			tails,
			label,
			labelW: 0
		};
		tracks.push(node);
		nodes[tr.id] = node;
	}

	function buildSensor(sn) {
		const g = F.svgEl('g', {}, byId('g-sensors'));
		const at = toPx(sn.at);
		const ring = F.svgEl(
			'circle',
			{
				cx: at[0],
				cy: at[1],
				r: HUD * 7.5,
				fill: 'none',
				stroke: '#ffffff',
				'stroke-width': HUD * 1.2
			},
			g
		);
		const label = F.svgEl('text', { class: 'el-label', 'dominant-baseline': 'central' }, g);
		label.textContent = sn.id;
		const node = { kind: 'sensor', id: sn.id, at, ring, label, labelW: 0 };
		statics.push(node);
		nodes[sn.id] = node;
	}

	function buildEffector(ef) {
		const g = F.svgEl('g', {}, byId('g-effectors'));
		const at = toPx(ef.at);
		F.svgEl(
			'rect',
			{
				x: at[0] - HUD * 5.5,
				y: at[1] - HUD * 5.5,
				width: HUD * 11,
				height: HUD * 11,
				fill: '#dff140'
			},
			g
		);
		const label = F.svgEl('text', { class: 'el-label', 'dominant-baseline': 'central' }, g);
		label.textContent = ef.id;
		const node = { kind: 'effector', id: ef.id, at, label, labelW: 0 };
		statics.push(node);
		nodes[ef.id] = node;
		if (ef.ask) {
			// The ask is picture.mjs's own panel, not the library's F.ask (that one is
			// overlay.mjs's typed ask, with its own classes, sizes and timing): `run? [y/N]`
			// on one line, the answer typed on from 0.7 s after, the result following in
			// lime. The panel sits below its effector's label, or on its left when it would
			// cross the plate's edge, which prepare() works out once.
			const panel = F.div('ask', panelsEl);
			panel.innerHTML =
				'<div><span class="q">run? </span><span class="keys">[y/N]</span><span class="ans"></span></div><div class="res"></div>';
			panel.querySelector('.res').textContent = ef.ask.result;
			asks.push({
				at: ef.ask.at,
				answer: ef.ask.answer,
				panel,
				ans: panel.querySelector('.ans'),
				res: panel.querySelector('.res'),
				eff: at,
				shown: -1
			});
		}
	}

	function buildTarget(tg) {
		const g = F.svgEl('g', {}, byId('g-target'));
		const at = toPx(tg.at);
		const h = HUD * 13,
			a = HUD * 6;
		// The target's own brackets: a lime reticle drawn as one path, not the library's
		// corner divs, and it does not move; it brightens with the sweep instead.
		const d =
			'M' +
			(at[0] - h) +
			' ' +
			(at[1] - h + a) +
			'L' +
			(at[0] - h) +
			' ' +
			(at[1] - h) +
			'L' +
			(at[0] - h + a) +
			' ' +
			(at[1] - h) +
			'M' +
			(at[0] + h - a) +
			' ' +
			(at[1] - h) +
			'L' +
			(at[0] + h) +
			' ' +
			(at[1] - h) +
			'L' +
			(at[0] + h) +
			' ' +
			(at[1] - h + a) +
			'M' +
			(at[0] + h) +
			' ' +
			(at[1] + h - a) +
			'L' +
			(at[0] + h) +
			' ' +
			(at[1] + h) +
			'L' +
			(at[0] + h - a) +
			' ' +
			(at[1] + h) +
			'M' +
			(at[0] - h + a) +
			' ' +
			(at[1] + h) +
			'L' +
			(at[0] - h) +
			' ' +
			(at[1] + h) +
			'L' +
			(at[0] - h) +
			' ' +
			(at[1] + h - a);
		const brackets = F.svgEl(
			'path',
			{ d, fill: 'none', stroke: '#dff140', 'stroke-width': HUD * 1.5 },
			g
		);
		F.svgEl('circle', { cx: at[0], cy: at[1], r: HUD * 1.8, fill: '#dff140' }, g);
		const label = F.svgEl('text', { class: 'el-label', 'dominant-baseline': 'central' }, g);
		label.textContent = tg.label;
		const node = { kind: 'target', id: tg.id, at, brackets, label, labelW: 0 };
		statics.push(node);
		nodes[tg.id] = node;
	}

	function buildLink(lk) {
		const g = F.svgEl('g', {}, byId('g-links'));
		const line = F.svgEl(
			'line',
			{ stroke: '#ffffff', 'stroke-width': HUD * 1, 'stroke-opacity': 0 },
			g
		);
		const dot = F.svgEl('circle', { r: HUD * 3, fill: '#dff140', opacity: 0 }, g);
		links.push({ fromId: lk.from, toId: lk.to, at: lk.at, line, dot });
	}

	function prepare() {
		for (const key in nodes) {
			const node = nodes[key];
			node.labelW = node.label.getComputedTextLength();
			if (node.kind !== 'track') {
				const gap = node.kind === 'target' ? HUD * 23 : HUD * 10;
				placeLabel(node, node.at, gap, 0);
				node.box = labelBox(node, node.at, gap, 0);
			}
		}
		// The ask panels: below their effector's label, or on its left when they would cross
		// the plate's edge.
		for (const a of asks) {
			const w = a.panel.offsetWidth;
			const left =
				a.eff[0] + HUD * 16 + w <= plateRight - 8 ? a.eff[0] + HUD * 16 : a.eff[0] - HUD * 16 - w;
			a.panel.style.left = left + 'px';
			a.panel.style.top = a.eff[1] + HUD * 14 + 'px';
		}
	}

	window.prep = function () {
		const plan = F.plan;
		const stage = document.getElementById('stage');

		// The scene's own classes, each rule moved from picture.mjs's stylesheet. The .chain,
		// .caption and .readout rules come with the primitives; where picture.mjs drew them
		// differently from the library, the old numbers are restyled in prep below and the
		// muted grey is restated in this stylesheet, which wins by coming later.
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.platebox { position: absolute; }
.platebox svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
/* Ring, cross and ruler weights are the plate.css numbers, hairlines kept one device pixel. */
.platebox .rings path { fill: none; stroke: ${F.PAPER}; stroke-width: 1; vector-effect: non-scaling-stroke; }
.platebox .cross {
  fill: none; stroke: ${F.PAPER}; stroke-width: 1; stroke-opacity: 0.24; stroke-dasharray: 2 7;
  vector-effect: non-scaling-stroke;
}
.platebox .ticks { fill: none; stroke: ${F.PAPER}; stroke-width: 1; stroke-opacity: 0.5; vector-effect: non-scaling-stroke; }
/* The sweep: the site's three conic layers and its radial mask, turning once in ${SWEEP_PERIOD} s. */
.sweep {
  position: absolute; inset: 0; border-radius: 50%; will-change: transform;
  background:
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 359.4deg, color-mix(in oklab, ${F.LIME} 88%, transparent) 360deg),
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 318deg, color-mix(in oklab, ${F.LIME} 14%, transparent) 344deg, color-mix(in oklab, ${F.LIME} 58%, transparent) 360deg),
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 280deg, color-mix(in oklab, ${F.LIME} 26%, transparent) 360deg);
  mask-image: radial-gradient(closest-side, #000 26%, transparent 90%);
  -webkit-mask-image: radial-gradient(closest-side, #000 26%, transparent 90%);
}
#marks { position: absolute; left: 0; top: 0; }
/* A mark's name: the halo is a stroke, not a text-shadow, so it reads over the plate and
   over a photograph alike. */
.el-label {
  font-family: '${F.FONT}'; font-size: ${TYPE.label}px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; fill: ${F.LIME};
  paint-order: stroke fill; stroke: ${F.INK}; stroke-width: 4px; stroke-opacity: 0.85;
}
.grain { position: absolute; left: 0; top: 0; opacity: 0.05; mix-blend-mode: screen; }
/* The ask is picture.mjs's own panel, not the library's: ink ground, a hairline border,
   no radius, its own pace. */
.ask {
  position: absolute; background: ${F.INK}; border: 1px solid ${F.LINE};
  padding: 12px 17px; font-family: '${F.FONT}'; font-size: ${TYPE.ask}px; font-weight: 500;
  letter-spacing: 0.1em; color: ${MUTED}; white-space: nowrap; opacity: 0;
}
.ask .keys { color: ${F.PAPER}; }
.ask .ans { color: ${F.LIME}; }
.ask .res { color: ${F.LIME}; margin-top: 5px; opacity: 0; }
/* picture.mjs lit its waiting chain steps with its own muted grey; the library's rule
   says #8b9099 (rts.mjs's), so the old value is restated here and wins by coming later. */
.chain-step { color: ${MUTED}; }
.trace {
  position: absolute; background: ${F.INK}; border: 1px solid ${F.LINE};
  padding: ${TRACE.pad}px;
}
.trace-head { position: relative; }
.trace-head span {
  position: absolute; top: 0;
  font-family: '${F.FONT}'; font-size: ${TYPE.traceHead}px; font-weight: 500;
  letter-spacing: 0.08em; text-transform: uppercase; color: ${MUTED};
  white-space: nowrap;
}
.trace-row { display: flex; align-items: center; }
.trace-id {
  width: ${TRACE.idCol}px; flex: none;
  font-family: '${F.FONT}'; font-size: ${TYPE.traceId}px; font-weight: 500;
  letter-spacing: 0.12em; color: ${F.LIME};
}
.trace-bar { position: relative; flex: 1; height: 14px; }
.trace-bar .seg { position: absolute; top: 0; height: 14px; border: 1px solid rgba(255, 255, 255, 0.2); }
.trace-bar .fill { position: absolute; inset: 1px; background: ${F.PAPER}; opacity: 0; }
/* The blinking block in a waiting ask segment. The library's own .cursor rule
   (overlay.mjs's ask caret) would size it, so height stays auto here and the block
   stretches between top and bottom as picture.mjs drew it. */
.trace-bar .cursor {
  position: absolute; top: 1px; bottom: 1px; height: auto; left: 4px; width: 9px;
  background: ${F.INK}; opacity: 0;
}
</style>`
		);

		// F.mode says whether the picture owns the frame or lies over a shot. The ink ground
		// and the grain exist only when it owns the frame; over a shot the page stays
		// transparent where nothing is drawn, as picture.mjs's --transparent was.
		if (F.mode === 'frames') stage.style.background = F.INK;

		// The plate's box: picture.mjs's geometry, fitted into the content box the safe area
		// leaves (centred between F.frame.top and H - F.frame.bottom, scaled to fit, the
		// tick ruler and the sweep going with it). At 0,0 it is picture.mjs's own numbers
		// to the pixel.
		const base = Math.round((RING_SHARE * F.H * PLATE_UNITS) / (2 * RING_OUTER));
		const contentH = F.H - F.frame.top - F.frame.bottom;
		const size = Math.round(base * Math.min(1, contentH / base));
		plate = { left: (F.W - size) / 2, top: F.frame.top + (contentH - size) / 2, size };
		plateRight = plate.left + plate.size;
		centre = [plate.left + plate.size / 2, plate.top + plate.size / 2];

		if (plan.plate !== 'none') {
			const box = F.div('platebox', stage);
			box.style.left = plate.left + 'px';
			box.style.top = plate.top + 'px';
			box.style.width = plate.size + 'px';
			box.style.height = plate.size + 'px';
			box.style.opacity = (plan.marksOpacity * (plan.plate === 'ring' ? 0.55 : 1)).toFixed(3);
			box.innerHTML = plan.plateMarkup + (plan.sweep ? '<div class="sweep" id="sweep"></div>' : '');
			sweepEl = plan.sweep ? byId('sweep') : null;
		}

		const marks = F.svgEl(
			'svg',
			{ id: 'marks', width: F.W, height: F.H, viewBox: `0 0 ${F.W} ${F.H}` },
			stage
		);
		F.svgEl('g', { id: 'g-links' }, marks);
		F.svgEl('g', { id: 'g-tracks' }, marks);
		F.svgEl('g', { id: 'g-sensors' }, marks);
		F.svgEl('g', { id: 'g-effectors' }, marks);
		F.svgEl('g', { id: 'g-target' }, marks);

		if (F.mode === 'frames') {
			// picture.mjs's own grain: an SVG turbulence filter over the whole frame, not the
			// library's canvas tile (that one is card.mjs's).
			const grain = F.svgEl('svg', { class: 'grain', width: F.W, height: F.H }, stage);
			grain.innerHTML =
				'<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>' +
				`<rect width="${F.W}" height="${F.H}" filter="url(#grain)"/>`;
		}

		panelsEl = document.createElement('div');
		panelsEl.id = 'panels';
		stage.appendChild(panelsEl);

		if (plan.caption) {
			// The caption is the shared F.caption restyled to picture.mjs's own place and
			// size: 56 px margin, 36 px from the top, 26 px type, and no halo, which
			// rts.mjs's caption carries and picture.mjs's did not. Under a safe area it
			// moves down by F.frame.top, as the chain header does.
			const cap = F.caption(stage, plan.caption);
			cap.style.left = PAD + 'px';
			cap.style.top = 36 + F.frame.top + 'px';
			cap.style.fontSize = TYPE.caption + 'px';
			cap.style.textShadow = 'none';
		}

		// The chain header is the library's, which took it from this very tool: the pixels
		// are picture.mjs's, chevrons and timings included. It sits at 36 px, moved down by
		// the safe area; only its waiting colour is corrected to the old muted grey in the
		// scene's stylesheet above.
		chainObj = plan.chain ? F.chain(stage, plan.chain.steps) : null;

		if (plan.trace) {
			// The strip: a header naming the steps once, then one row per agent, its id in
			// lime and its bar divided left to right along the order, a 2 px gap keeping
			// each segment's hairline to itself. The layout numbers were worked out on the
			// node side, where traceHtml worked them out before. Under a safe area the
			// strip moves up by F.frame.bottom.
			const tr = plan.trace;
			const el = F.div('trace', stage);
			el.id = 'trace';
			el.style.left = tr.left + 'px';
			el.style.top = tr.top - F.frame.bottom + 'px';
			el.style.width = tr.width + 'px';
			const head = F.div('trace-head', el);
			head.style.height = TRACE.headH + 'px';
			head.style.marginLeft = TRACE.idCol + TRACE.gapId + 'px';
			tr.order.forEach((name, i) => {
				const span = document.createElement('span');
				span.style.left = (i * (tr.segW + TRACE.segGap)).toFixed(2) + 'px';
				span.textContent = name;
				head.appendChild(span);
			});
			tr.rows.forEach((row, ri) => {
				const rowEl = F.div('trace-row', el);
				rowEl.style.height = TRACE.rowH + 'px';
				rowEl.style.marginTop = TRACE.rowGap + 'px';
				const id = F.div('trace-id', rowEl);
				id.textContent = row.id;
				const bar = F.div('trace-bar', rowEl);
				const segs = [];
				tr.order.forEach((name, i) => {
					const seg = F.div('seg', bar);
					seg.setAttribute('data-row', String(ri));
					seg.setAttribute('data-step', name);
					seg.style.left = (i * (tr.segW + TRACE.segGap)).toFixed(2) + 'px';
					seg.style.width = tr.segW.toFixed(2) + 'px';
					segs.push({
						name,
						fill: F.div('fill', seg),
						cursor: name === 'ask' ? F.div('cursor', seg) : null
					});
				});
				traceRows.push({ steps: row.steps, segs });
			});
		}

		if (plan.readout) {
			// The foot readout is the shared F.readout restyled to picture.mjs's own numbers:
			// 56 px margins, 54 px tall, a 1 px hairline, 24 px type, and picture.mjs's
			// muted grey, not rts.mjs's. It stands on the foot, moved up by the safe area
			// (the library sets bottom from F.frame).
			readoutObj = F.readout(stage, {
				left: [
					['TRACKS', plan.readout.tracks],
					['SENSORS', plan.readout.sensors],
					['EFFECTORS', plan.readout.effectors]
				],
				task: plan.readout.task
			});
			readoutObj.el.style.left = PAD + 'px';
			readoutObj.el.style.right = PAD + 'px';
			readoutObj.el.style.height = TYPE.readout + 30 + 'px';
			readoutObj.el.style.borderTopWidth = '1px';
			readoutObj.el.style.fontSize = TYPE.readout + 'px';
			readoutObj.el.style.color = MUTED;
		}

		// The marks, built once from the plan as picture.mjs's build() built them.
		plan.tracks.forEach(buildTrack);
		plan.sensors.forEach(buildSensor);
		plan.effectors.forEach(buildEffector);
		buildTarget(plan.target);
		plan.links.forEach(buildLink);
		// The labels and the ask panels are measured with the real font, which the runner
		// has loaded before prep.
		prepare();
		return true;
	};

	window.render = function (t) {
		// picture.mjs drove its page with times at six decimals ('render(' + t.toFixed(6) +
		// ')'); the runner hands eight. The scene takes the old precision, so every mark
		// lands where picture.mjs put it and the pixels stay the old tool's.
		t = Number(t.toFixed(6));

		// The sweep is absent when the scenario turns it off or leaves the plate out entirely.
		if (sweepEl)
			sweepEl.style.transform = 'rotate(' + (((t / SWEEP_PERIOD) * 360) % 360).toFixed(3) + 'deg)';

		// What the labels have to keep clear of: the fixed marks' names, in a fixed order.
		const placed = [];
		for (const st of statics) placed.push(st.box);

		// Collapsed labels: tracks within collapseRadius of each other (in plate-box units)
		// share one name, the first track of the group plus a count. Union-find over the
		// pairwise distances.
		const plan = F.plan;
		const collapse = plan.labels === 'collapse';
		const pos = [];
		for (const tr of tracks) pos.push(trackPos(tr, t));
		let gSize = null,
			gLeader = null,
			find = null;
		if (collapse && tracks.length > 1) {
			const parent = [];
			for (let i = 0; i < tracks.length; i++) parent.push(i);
			find = function (x) {
				while (parent[x] !== x) x = parent[x];
				return x;
			};
			const reach = plan.collapseRadius * plan.collapseRadius * plate.size * plate.size;
			for (let a = 0; a < tracks.length; a++) {
				for (let b = a + 1; b < tracks.length; b++) {
					const dx = pos[a][0] - pos[b][0],
						dy = pos[a][1] - pos[b][1];
					if (dx * dx + dy * dy <= reach) parent[find(a)] = find(b);
				}
			}
			gSize = {};
			gLeader = {};
			for (let i = 0; i < tracks.length; i++) {
				const root = find(i);
				gSize[root] = (gSize[root] || 0) + 1;
				if (gLeader[root] === undefined || i < gLeader[root]) gLeader[root] = i;
			}
		}

		for (let i = 0; i < tracks.length; i++) {
			const node = tracks[i];
			const p = pos[i];
			node.dot.setAttribute('cx', p[0].toFixed(2));
			node.dot.setAttribute('cy', p[1].toFixed(2));
			// The tail: short strokes back along where the dot has just been, fading as they
			// go. Off the moving part of the path they collapse to nothing, so a resting dot
			// leaves no tail.
			for (let k = 0; k < TAIL_N; k++) {
				const q = trackPos(node, F.clamp(t - (k + 1) * TAIL_STEP, node.start, node.end));
				node.tails[k].setAttribute(
					'd',
					'M' +
						q[0].toFixed(2) +
						' ' +
						q[1].toFixed(2) +
						'L' +
						p[0].toFixed(2) +
						' ' +
						p[1].toFixed(2)
				);
				node.tails[k].setAttribute(
					'stroke-opacity',
					((1 - (k + 1) / (TAIL_N + 1)) * 0.5).toFixed(3)
				);
			}
			// The labels lay out after the dots: fixed labels hold their place, track labels
			// step aside only when they would write over one of them. A track whose group
			// has a shared name keeps its label dark unless it is the one that carries it.
			let text = node.id;
			if (gSize) {
				const root = find(i);
				if (gSize[root] > 1 && gLeader[root] !== i) text = null;
				else if (gSize[root] > 1) text = node.id + ' +' + (gSize[root] - 1);
			}
			if (text === null) {
				node.label.setAttribute('opacity', '0');
			} else {
				if (node.label.textContent !== text) node.label.textContent = text;
				node.labelW = labelWidth(text, node.label);
				const dy = declutter(node, p, GAP, placed);
				placeLabel(node, p, GAP, dy);
				placed.push(labelBox(node, p, GAP, dy));
				node.label.setAttribute('opacity', '1');
			}
		}

		for (const st of statics) {
			const g = glow(t, bearingOf(st.at));
			if (st.kind === 'sensor') st.ring.setAttribute('stroke-opacity', (0.7 + 0.3 * g).toFixed(3));
			if (st.kind === 'target')
				st.brackets.setAttribute('stroke-opacity', (0.85 + 0.15 * g).toFixed(3));
		}

		for (const lk of links) {
			const p1 = nodePos(nodes[lk.fromId], t),
				p2 = nodePos(nodes[lk.toId], t);
			const on = t >= lk.at;
			const fade = F.clamp((t - lk.at) / 0.25, 0, 1);
			const lit = on ? glow(t, bearingOf([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2])) : 0;
			lk.line.setAttribute('x1', p1[0].toFixed(2));
			lk.line.setAttribute('y1', p1[1].toFixed(2));
			lk.line.setAttribute('x2', p2[0].toFixed(2));
			lk.line.setAttribute('y2', p2[1].toFixed(2));
			lk.line.setAttribute(
				'stroke-opacity',
				on ? (0.35 * fade + 0.3 * lit * fade).toFixed(3) : '0'
			);
			const u = F.clamp((t - lk.at) / 0.6, 0, 1);
			if (!on) {
				lk.dot.setAttribute('opacity', '0');
			} else {
				const e = easeInOut(u);
				lk.dot.setAttribute('cx', (p1[0] + (p2[0] - p1[0]) * e).toFixed(2));
				lk.dot.setAttribute('cy', (p1[1] + (p2[1] - p1[1]) * e).toFixed(2));
				lk.dot.setAttribute(
					'opacity',
					u < 1 ? '0.95' : F.clamp(1 - (t - lk.at - 0.6) / 0.3, 0, 1).toFixed(3)
				);
			}
		}

		for (const ask of asks) {
			ask.panel.style.opacity = F.clamp((t - ask.at) / 0.15, 0, 1).toFixed(3);
			// The answer types on from 0.7 s after the panel, then the result follows in lime.
			const chars = F.clamp(Math.floor((t - (ask.at + 0.7)) / 0.07), 0, ask.answer.length);
			if (chars !== ask.shown) {
				ask.ans.textContent = ask.answer.slice(0, chars);
				ask.shown = chars;
			}
			ask.res.style.opacity = F.clamp(
				(t - (ask.at + 0.7 + ask.answer.length * 0.07 + 0.2)) / 0.15,
				0,
				1
			).toFixed(3);
		}

		if (readoutObj) readoutObj.update(t, plan.seconds);

		if (chainObj) chainObj.update(t, plan.chain.at);

		// The trace strip: each segment fills at its time, the waiting row's ask segment in
		// lime with a blinking block in it, on for half of a 1.06 s cycle, the phase set so
		// a still at a question's height catches it lit.
		if (plan.trace) {
			const blink = (t + 0.53) % 1.06 < 0.53;
			for (const row of traceRows) {
				const waiting =
					row.steps.ask !== undefined &&
					t >= row.steps.ask &&
					(row.steps.answer === undefined || t < row.steps.answer);
				for (const sg of row.segs) {
					const at = row.steps[sg.name];
					const on = at !== undefined && t >= at;
					sg.fill.style.opacity = on ? F.clamp((t - at) / 0.15, 0, 1).toFixed(3) : '0';
					sg.fill.style.background = waiting && sg.name === 'ask' ? '#dff140' : '#ffffff';
					if (sg.cursor) sg.cursor.style.opacity = waiting && blink ? '1' : '0';
				}
			}
		}
	};
})();
