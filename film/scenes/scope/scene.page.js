// The scope scene's page: the plan-position indicator and its render(t). prep
// sizes the disc to the content box the safe area names, bakes the static
// picture (coast clutter, rings, ticks, labels, sites), places every static
// label where the sweep test says nothing crosses it, and validates the lot;
// render(t) moves the trace and its afterglow, walks the blips along their
// courses, flares them as the trace passes, holds A03's lock bracket, and then
// checks the frame the way the chart does: a label that touches another label,
// or covers a mark that is not its own, or sits outside the disc, stops the
// render naming the time and the two things. The plan arrives on F.plan before
// prep runs. Everything is a pure function of time.
'use strict';

(function () {
	const F = window.F;
	// The plan and the safe area arrive on F only after the page is up, before
	// prep runs, so everything that reads them is filled in there, as the card
	// and the overlay do it.
	let plan = null;

	// The projection, the same constants scene.mjs keeps: kilometres about the
	// radar site, north up, then to the disc by the range scale.
	const SITE = [-0.1, 54.12];
	const KX = 111.32 * Math.cos((SITE[1] * Math.PI) / 180);
	const KY = 110.57;

	let W = 0;
	let H = 0;
	let TOP = 0;
	let BOTTOM = 0;
	let CX = 0;
	let CY = 0;
	let R = 0;
	let SCALE = 1;
	let TGT = '';
	let RATE = 90; // trace degrees a second
	let targetIdx = -1;

	const INK = F.INK;
	const PAPER = F.PAPER;
	const LIME = F.LIME;
	const MUTED = F.MUTED;
	const FONT = F.FONT;

	// The disc's margin inside the content box: it leaves the caption, the chain
	// header and the foot readout their bands at either safe area.
	const MARGIN = 96;
	const FLARE_S = 1.2; // a blip's flare decays over about this many seconds
	const DOT_STEP = 0.4; // seconds between a blip's history dots
	const DOT_N = 3;
	const BLIP_R = 3.5;
	const TGT_BLIP_R = 4.5;
	const DOT_R = 2.2;
	const BRACKET_HALF = 12;
	const BRACKET_ARM = 7;
	const LABEL_HALF_H = 13; // a 26 px label's box, half height
	const GLYPH_HALF_H = 10; // the ink of such a label, half height
	const LABEL_PAD = 2; // a label box's own padding, each side
	const GRACE = 2; // labels may approach this closely before it counts
	const RING_IN = 22; // a ring label sits this far inside its ring
	const RIM_LABEL_IN = 56; // the outer ring's label, inside the rim
	const CARDINAL_IN = 13; // cardinal letters, inside the rim
	// The target's label ends this far left of its blip: wider than the bracket,
	// because A04's blip and its history dots run just up the same bearing and
	// the line must not reach across them.
	const RIGHT_GAP = 40;

	const clamp = F.clamp;
	const toKm = (p) => [(p[0] - SITE[0]) * KX, (p[1] - SITE[1]) * KY];
	const project = (p) => {
		const km = toKm(p);
		return [CX + km[0] * SCALE, CY - km[1] * SCALE]; // north up, screen y down
	};
	const wrap360 = (a) => ((a % 360) + 360) % 360;

	// The site's own ease-in-out, cubic-bezier(0.65, 0, 0.35, 1), solved for y at
	// x, as the chart's tracks ran; the scope picks them up mid-course.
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
		const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
		const sampleDX = (t) => (3 * ax + 2 * bx) * t + cx;
		const sampleY = (t) => ((ay * t + by) * t + cy) * t;
		return (x) => {
			let t = x;
			for (let i = 0; i < 10; i++) {
				const e = sampleX(t) - x;
				if (Math.abs(e) < 1e-6) break;
				const d = sampleDX(t);
				if (Math.abs(d) < 1e-7) break;
				t -= e / d;
			}
			return clamp(sampleY(t), 0, 1);
		};
	})();

	// A track's position at a course time; past either end it holds.
	function coursePos(tr, ct) {
		const u = easeInOut(clamp(ct / plan.course, 0, 1));
		return [tr.from[0] + (tr.to[0] - tr.from[0]) * u, tr.from[1] + (tr.to[1] - tr.from[1]) * u];
	}

	// Boxes. Labels and marks both live as rectangles; owners name what a box
	// belongs to, and a label may sit on its own mark.
	const boxOf = (name, owner, cx, cy, w, halfH) => ({
		name,
		owner,
		x0: cx - w / 2,
		x1: cx + w / 2,
		y0: cy - halfH,
		y1: cy + halfH
	});
	const boxEnd = (name, owner, right, cy, w, halfH) => ({
		name,
		owner,
		x0: right - w,
		x1: right,
		y0: cy - halfH,
		y1: cy + halfH
	});
	const glyphOf = (b) => ({
		name: b.name,
		owner: b.owner,
		x0: (b.x0 + b.x1) / 2 - (b.x1 - b.x0) / 2 + LABEL_PAD / 2,
		x1: (b.x0 + b.x1) / 2 + (b.x1 - b.x0) / 2 - LABEL_PAD / 2,
		y0: (b.y0 + b.y1) / 2 - GLYPH_HALF_H,
		y1: (b.y0 + b.y1) / 2 + GLYPH_HALF_H
	});
	// Is a box wholly inside the disc of radius r about the disc centre? The
	// farthest point of an axis-aligned box from any centre is one of its corners.
	const inRadius = (b, r) =>
		Math.hypot(b.x0 - CX, b.y0 - CY) <= r &&
		Math.hypot(b.x1 - CX, b.y0 - CY) <= r &&
		Math.hypot(b.x0 - CX, b.y1 - CY) <= r &&
		Math.hypot(b.x1 - CX, b.y1 - CY) <= r;
	const hit = (a, b, g) => a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g;

	const boxText = (b) =>
		`(${b.x0.toFixed(0)}..${b.x1.toFixed(0)}, ${b.y0.toFixed(0)}..${b.y1.toFixed(0)})`;

	function firstCollision(labels, marks) {
		for (let i = 0; i < labels.length; i++) {
			const A = labels[i];
			for (let j = i + 1; j < labels.length; j++) {
				const B = labels[j];
				if (hit(A, B, GRACE)) {
					return `label "${A.name}" ${boxText(A)} overlaps label "${B.name}" ${boxText(B)}`;
				}
			}
			for (let m = 0; m < marks.length; m++) {
				const M = marks[m];
				if (M.owner === A.owner) continue;
				if (hit(A, M, 0)) {
					return `label "${A.name}" ${boxText(A)} covers mark "${M.name}" ${boxText(M)}`;
				}
			}
		}
		return null;
	}

	// Everything that moves, as boxes, at one time: the blips and their history
	// dots, the target's bracket and its two labels. Static checks walk this over
	// the whole clip so a label placed now cannot be run over later.
	function movingBoxes(t) {
		const labels = [];
		const marks = [];
		const ct = plan.t0 + t;
		for (let i = 0; i < plan.tracks.length; i++) {
			const tr = plan.tracks[i];
			const pos = coursePos(tr, ct);
			const km = toKm(pos);
			const dKm = Math.hypot(km[0], km[1]);
			const p = [CX + km[0] * SCALE, CY - km[1] * SCALE];
			const inside = dKm * SCALE + BLIP_R + 1 < R;
			if (!inside) continue;
			marks.push(boxOf('blip ' + tr.id, 'tr:' + i, p[0], p[1], 2 * (BLIP_R + 1), BLIP_R + 1));
			for (let k = 1; k <= DOT_N; k++) {
				const tk = ct - k * DOT_STEP;
				if (tk < 0) continue;
				const q = project(coursePos(tr, tk));
				if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5) continue; // held: the dots collapse
				marks.push(boxOf(`trail ${k} ${tr.id}`, 'tr:' + i, q[0], q[1], 2 * (DOT_R + 1), DOT_R + 1));
			}
			if (i === targetIdx) {
				// One line beside the bracket: name and whole-kilometre range. The
				// target's labels move with it, so the line is the y-thinnest box
				// that carries both, and sits clear of A04's blip and its history
				// dots, which run just up the same bearing.
				const text = tr.id + ' \u00b7 ' + Math.round(dKm) + ' KM';
				labels.push(boxEnd(text, 'tr:' + i, p[0] - RIGHT_GAP, p[1], textWidth(text), LABEL_HALF_H));
				marks.push(
					boxOf(
						'bracket ' + tr.id,
						'tr:' + i,
						p[0],
						p[1],
						2 * (BRACKET_HALF + 1.5),
						BRACKET_HALF + 1.5
					)
				);
			}
		}
		return { labels, marks };
	}

	// Measured text widths, cached: SVG texts are measured once per string with
	// the real font (prep runs after the fonts are loaded).
	const widths = {};
	let measureEl = null;
	function textWidth(s) {
		if (widths[s] === undefined) {
			measureEl.textContent = s;
			widths[s] = measureEl.getComputedTextLength() + LABEL_PAD;
		}
		return widths[s];
	}

	const svgEl = (tag, attrs, parent) => F.svgEl(tag, attrs, parent);

	let glowEl = null;
	let traceGlow = null;
	let traceCore = null;
	let blipNodes = [];
	let bracketEl = null;
	let tgtLabel = null;
	let chainCtl = null;
	let readoutCtl = null;

	// The static picture's boxes, filled in by prep and used by every frame's
	// check: furniture, ring labels, cardinal letters, the labelled site.
	const staticLabels = [];
	const staticMarks = [];

	// What the trace's angle is at t, clockwise from north.
	const traceAngle = (t) => plan.traceStart + (t * 360) / plan.sweep;

	window.prep = function () {
		plan = F.plan;
		W = F.W;
		H = F.H;
		TOP = F.frame.top;
		BOTTOM = F.frame.bottom;
		CX = W / 2;
		CY = TOP + (H - TOP - BOTTOM) / 2;
		// The largest disc that fits the content box with that margin.
		R = (H - TOP - BOTTOM) / 2 - MARGIN;
		SCALE = R / plan.range; // px per km
		TGT = plan.target;
		RATE = 360 / plan.sweep;
		targetIdx = plan.tracks.findIndex((tr) => tr.id === TGT);
		const stage = F.stage;
		stage.style.background = INK;
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.scope-svg { position: absolute; left: 0; top: 0; }
.ring { fill: none; stroke: ${MUTED}; stroke-opacity: 0.5; stroke-width: 1; }
.rim { fill: none; stroke: ${MUTED}; stroke-opacity: 0.9; stroke-width: 1.5; }
.tick { stroke: ${MUTED}; stroke-opacity: 0.7; stroke-width: 2; }
.coast-fill { fill: ${PAPER}; fill-opacity: 0.03; fill-rule: evenodd; stroke: none; }
.coast-a { fill: none; stroke: ${MUTED}; stroke-opacity: 0.45; stroke-width: 2; stroke-dasharray: 7 6; }
.coast-b { fill: none; stroke: ${PAPER}; stroke-opacity: 0.12; stroke-width: 2.5; stroke-dasharray: 1.5 9; stroke-linecap: round; }
.scope-text {
  font-family: '${FONT}', monospace; font-weight: 500; font-size: 26px;
  letter-spacing: 0.12em; paint-order: stroke fill; stroke: ${INK}; stroke-width: 3.5px; stroke-opacity: 0.75;
}
.ring-label { fill: ${MUTED}; text-anchor: middle; }
.cardinal { fill: ${PAPER}; fill-opacity: 0.9; text-anchor: middle; }
.site-label { fill: ${PAPER}; }
.escort-label { fill: ${LIME}; }
.tgt-label { fill: ${LIME}; text-anchor: end; }
.site-mark { stroke: ${PAPER}; stroke-width: 2; fill: none; }
.escort-mark { fill: ${LIME}; stroke: none; }
.blip { fill: ${PAPER}; fill-opacity: 0.95; }
.trail-dot { fill: ${PAPER}; }
.bloom { fill: ${PAPER}; stroke: none; }
.bracket { fill: none; stroke: ${LIME}; stroke-width: 3; }
.leader { stroke: ${PAPER}; stroke-opacity: 0.3; stroke-width: 1.5; }
</style>`
		);

		// The afterglow: the sector the trace has just crossed, lime fading to
		// nothing over about a third of a turn, clipped by the disc itself. The
		// bright edge of the gradient sits 120 degrees into the element, so the
		// element is rotated 120 degrees behind the trace to put that edge on it.
		const glow = document.createElement('div');
		glow.style.cssText =
			'position:absolute;border-radius:50%;will-change:transform;' +
			`left:${CX - R}px;top:${CY - R}px;width:${2 * R}px;height:${2 * R}px;background:conic-gradient(from 0deg at 50% 50%,` +
			'rgba(223,241,64,0) 0deg, rgba(223,241,64,0.05) 45deg, rgba(223,241,64,0.13) 85deg,' +
			'rgba(223,241,64,0.24) 116deg, rgba(223,241,64,0.26) 120deg, rgba(223,241,64,0) 120.6deg,' +
			'rgba(223,241,64,0) 360deg)';
		stage.appendChild(glow);
		glowEl = glow;
		// The grain over the phosphor, under the scope's own markings, as the card
		// lays its grain under its lines.
		F.grain(stage);

		const svg = svgEl(
			'svg',
			{
				class: 'scope-svg',
				width: W,
				height: H,
				viewBox: `0 0 ${W} ${H}`
			},
			stage
		);
		// A measuring text off-scene, first of all: label widths decide placements,
		// and the real face is loaded before prep runs.
		measureEl = svgEl(
			'text',
			{ x: -9999, y: -9999, class: 'scope-text', visibility: 'hidden' },
			svg
		);
		const defs = svgEl('defs', {}, svg);
		const clip = svgEl('clipPath', { id: 'scopeclip' }, defs);
		svgEl('circle', { cx: CX, cy: CY, r: R }, clip);
		const disc = svgEl('g', { 'clip-path': 'url(#scopeclip)' }, svg);

		// Land as the radar sees it: the coast rings baked into the plan as
		// kilometres about the site, drawn as a faint speckled band with a whisper
		// of fill so the landmass reads.
		let dFill = '';
		for (const ring of plan.coast) {
			dFill +=
				'M' +
				ring
					.map((p) => (CX + p[0] * SCALE).toFixed(1) + ' ' + (CY - p[1] * SCALE).toFixed(1))
					.join('L') +
				'Z';
		}
		if (dFill) {
			svgEl('path', { d: dFill, class: 'coast-fill' }, disc);
			svgEl('path', { d: dFill, class: 'coast-a' }, disc);
			svgEl('path', { d: dFill, class: 'coast-b' }, disc);
		}

		// Range rings at a quarter, half, three quarters and the full range, and
		// bearing ticks on the rim every 10 degrees, longer every 30; the four
		// cardinals take the place of the ticks at 0, 90, 180 and 270.
		for (let k = 1; k < 4; k++) {
			svgEl('circle', { cx: CX, cy: CY, r: (R * k) / 4, class: 'ring' }, disc);
		}
		svgEl('circle', { cx: CX, cy: CY, r: R, class: 'rim' }, disc);
		for (let deg = 0; deg < 360; deg += 10) {
			if (deg % 90 === 0) continue;
			const a = (deg * Math.PI) / 180;
			const len = deg % 30 === 0 ? 18 : 10;
			const s = Math.sin(a);
			const c = Math.cos(a);
			svgEl(
				'line',
				{
					x1: (CX + R * s).toFixed(2),
					y1: (CY - R * c).toFixed(2),
					x2: (CX + (R - len) * s).toFixed(2),
					y2: (CY - (R - len) * c).toFixed(2),
					class: 'tick'
				},
				disc
			);
		}

		// The radar at the centre, then the sites where the disc holds them.
		svgEl('circle', { cx: CX, cy: CY, r: 7, class: 'site-mark' }, disc);
		svgEl('circle', { cx: CX, cy: CY, r: 2.5, fill: PAPER }, disc);
		staticMarks.push(boxOf('mark centre', 'scope', CX, CY, 17, 8));
		for (const site of plan.sites) {
			const p = project(site.at);
			const km = toKm(site.at);
			const d = Math.hypot(km[0], km[1]) * SCALE;
			if (d + 8 >= R) continue; // beyond the rim: the radar does not see it
			const owner = 'site:' + site.id;
			if (site.kind === 'port') {
				svgEl(
					'rect',
					{ x: p[0] - 6.5, y: p[1] - 6.5, width: 13, height: 13, class: 'site-mark' },
					disc
				);
				staticMarks.push(boxOf('mark ' + site.id, owner, p[0], p[1], 15, 7.5));
			} else if (site.kind === 'yard') {
				svgEl(
					'path',
					{
						d:
							'M' +
							(p[0] - 6) +
							' ' +
							(p[1] - 6) +
							'L' +
							(p[0] + 6) +
							' ' +
							(p[1] + 6) +
							'M' +
							(p[0] + 6) +
							' ' +
							(p[1] - 6) +
							'L' +
							(p[0] - 6) +
							' ' +
							(p[1] + 6),
						class: 'site-mark'
					},
					disc
				);
				staticMarks.push(boxOf('mark ' + site.id, owner, p[0], p[1], 14, 7));
			} else {
				svgEl(
					'rect',
					{ x: p[0] - 5.5, y: p[1] - 5.5, width: 11, height: 11, class: 'escort-mark' },
					disc
				);
				staticMarks.push(boxOf('mark ' + site.id, owner, p[0], p[1], 13, 6.5));
			}
			// A named site carries its name where the cue's offset puts it, with a
			// hairline leader from the name down to the mark.
			if (site.labelOffset) {
				const lx = p[0] + site.labelOffset[0];
				const ly = p[1] + site.labelOffset[1];
				svgEl(
					'line',
					{
						x1: lx.toFixed(2),
						y1: (ly + LABEL_HALF_H + 3).toFixed(2),
						x2: p[0].toFixed(2),
						y2: (p[1] - 8).toFixed(2),
						class: 'leader'
					},
					disc
				);
				const label = svgEl(
					'text',
					{
						x: lx.toFixed(2),
						y: ly.toFixed(2),
						class: 'scope-text ' + (site.kind === 'escort' ? 'escort-label' : 'site-label'),
						'text-anchor': 'middle',
						'dominant-baseline': 'central'
					},
					svg
				);
				label.textContent = site.id;
				staticLabels.push(
					boxOf('label ' + site.id, owner, lx, ly, textWidth(site.id), LABEL_HALF_H)
				);
			}
		}

		// The blips: one bright dot each, up to three faded dots behind it along
		// its course, and a bloom the trace lights as it passes.
		const blipsG = svgEl('g', {}, disc);
		for (let i = 0; i < plan.tracks.length; i++) {
			const node = { tr: plan.tracks[i], idx: i, dot: null, dots: [], bloom: null };
			node.bloom = svgEl('circle', { r: 0, class: 'bloom', opacity: 0 }, blipsG);
			for (let k = 0; k < DOT_N; k++) {
				node.dots.push(svgEl('circle', { r: DOT_R, class: 'trail-dot', opacity: 0 }, blipsG));
			}
			node.dot = svgEl(
				'circle',
				{ r: i === targetIdx ? TGT_BLIP_R : BLIP_R, class: 'blip' },
				blipsG
			);
			blipNodes.push(node);
		}

		// The target's lock bracket and its name-and-range line.
		bracketEl = svgEl('path', { d: '', class: 'bracket', 'stroke-opacity': 0 }, svg);
		tgtLabel = svgEl(
			'text',
			{ x: 0, y: 0, class: 'scope-text tgt-label', 'dominant-baseline': 'central' },
			svg
		);
		tgtLabel.textContent = TGT;

		// The trace: one bright radial line, with a soft under-glow the width of a
		// return, drawn over the clutter and under the blips.
		const traceG = svgEl('g', {}, svg);
		traceGlow = svgEl(
			'line',
			{
				x1: CX,
				y1: CY,
				x2: CX,
				y2: CY - R,
				stroke: LIME,
				'stroke-opacity': 0.15,
				'stroke-width': 9
			},
			traceG
		);
		traceCore = svgEl(
			'line',
			{
				x1: CX,
				y1: CY,
				x2: CX,
				y2: CY - R,
				stroke: LIME,
				'stroke-opacity': 0.95,
				'stroke-width': 3
			},
			traceG
		);

		buildDiscLabels(svg);

		// The furniture, from the library, so the safe area moves it.
		F.caption(stage, 'THE SCOPE');
		chainCtl = F.chain(stage, ['SENSE', 'PLAN', 'EFFECT', 'VERIFY']);
		readoutCtl = F.readout(stage, {
			left: [
				['RANGE', plan.range + ' KM'],
				['SWEEP', plan.sweep + ' S'],
				['TRACKS', String(plan.tracks.length)]
			],
			task: plan.task
		});
		staticLabels.push(rectBox('caption', document.querySelector('.caption'), 'furn'));
		staticLabels.push(rectBox('chain', chainCtl.el, 'furn'));
		staticLabels.push(rectBox('readout', readoutCtl.el.querySelector('span'), 'furn'));
		staticLabels.push(rectBox('task', readoutCtl.el.querySelectorAll('span')[1], 'furn'));

		validateStatics();
		return true;
	};

	function rectBox(name, el, owner) {
		const r = el.getBoundingClientRect();
		return { name, owner, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom };
	}

	// The ring labels and the cardinal letters. A ring label sits just inside its
	// ring on the upward vertical; when the sweep test finds the vertical taken
	// (a blip working up the column), it walks round its ring in 5 degree steps
	// until it is somewhere where nothing else is, as the brief allows.
	function buildDiscLabels(svg) {
		const ringKm = [0.25, 0.5, 0.75, 1].map((f) => Math.round(plan.range * f));
		const bearings = [0];
		for (let k = 1; k <= 12; k++) {
			bearings.push(-5 * k, 5 * k);
		}
		for (let k = 0; k < 4; k++) {
			const km = ringKm[k];
			const text = k === 3 ? km + ' KM' : String(km);
			const w = textWidth(text);
			const ringR = (R * (k + 1)) / 4;
			const labelR = k === 3 ? R - RIM_LABEL_IN : ringR - RING_IN;
			let placed = null;
			for (const brg of bearings) {
				const a = (brg * Math.PI) / 180;
				const cx = CX + labelR * Math.sin(a);
				const cy = CY - labelR * Math.cos(a);
				const box = boxOf('label ' + text, 'ring:' + k, cx, cy, w, LABEL_HALF_H);
				if (!inRadius(glyphOf(box), R)) continue;
				if (firstCollision([box], staticLabels.concat(staticMarks))) continue;
				if (sweepBlocked(box)) continue;
				placed = { box, cx, cy };
				break;
			}
			if (!placed) throw new Error(`label "${text}" has nowhere clear on its ring`);
			const el = svgEl(
				'text',
				{
					x: placed.cx.toFixed(2),
					y: placed.cy.toFixed(2),
					class: 'scope-text ring-label',
					'dominant-baseline': 'central'
				},
				svg
			);
			el.textContent = text;
			staticLabels.push(placed.box);
		}
		const DIRS = [
			['N', 0],
			['E', 90],
			['S', 180],
			['W', 270]
		];
		for (const [ch, deg] of DIRS) {
			const a = (deg * Math.PI) / 180;
			const cx = CX + (R - CARDINAL_IN) * Math.sin(a);
			const cy = CY - (R - CARDINAL_IN) * Math.cos(a);
			const el = svgEl(
				'text',
				{
					x: cx.toFixed(2),
					y: cy.toFixed(2),
					class: 'scope-text cardinal',
					'dominant-baseline': 'central'
				},
				svg
			);
			el.textContent = ch;
			staticLabels.push(boxOf('label ' + ch, 'card:' + ch, cx, cy, textWidth(ch), LABEL_HALF_H));
		}
	}

	// Does anything that moves cross this box at any frame of the clip?
	function sweepBlocked(box) {
		const frames = Math.max(40, Math.round(plan.seconds * 24));
		for (let k = 0; k <= frames; k++) {
			const t = (plan.seconds * k) / frames;
			const mv = movingBoxes(t);
			if (firstCollision([box], staticMarks.concat(mv.marks))) return true;
			if (firstCollision([box], mv.labels)) return true;
		}
		return false;
	}

	// The static picture must stand on its own: every label inside the disc (by
	// its ink, not its line box; the furniture lives outside and is excused),
	// none touching another, none on a mark, and none crossed by the sweep.
	function validateStatics() {
		for (const b of staticLabels) {
			if (b.owner.startsWith('furn')) continue;
			if (!inRadius(glyphOf(b), R)) throw new Error(`label "${b.name}" lies outside the disc`);
		}
		const collision = firstCollision(staticLabels, staticMarks);
		if (collision) throw new Error(collision);
		for (const b of staticLabels) {
			if (!b.owner.startsWith('site')) continue;
			if (sweepBlocked(b)) {
				throw new Error(`label "${b.name}" is crossed during the clip; move its labelOffset`);
			}
		}
	}

	function bracketPath(cx, cy, h, a) {
		return (
			'M' +
			(cx - h) +
			' ' +
			(cy - h + a) +
			'L' +
			(cx - h) +
			' ' +
			(cy - h) +
			'L' +
			(cx - h + a) +
			' ' +
			(cy - h) +
			'M' +
			(cx + h - a) +
			' ' +
			(cy - h) +
			'L' +
			(cx + h) +
			' ' +
			(cy - h) +
			'L' +
			(cx + h) +
			' ' +
			(cy - h + a) +
			'M' +
			(cx + h) +
			' ' +
			(cy + h - a) +
			'L' +
			(cx + h) +
			' ' +
			(cy + h) +
			'L' +
			(cx + h - a) +
			' ' +
			(cy + h) +
			'M' +
			(cx - h + a) +
			' ' +
			(cy + h) +
			'L' +
			(cx - h) +
			' ' +
			(cy + h) +
			'L' +
			(cx - h) +
			' ' +
			(cy + h - a)
		);
	}

	window.render = function (t) {
		const aRad = (traceAngle(t) * Math.PI) / 180;
		const sx = Math.sin(aRad);
		const c = Math.cos(aRad);
		// The afterglow trails the trace: its bright edge sits 120 degrees into
		// the element, so the element turns 120 degrees behind the trace.
		glowEl.style.transform = 'rotate(' + (traceAngle(t) - 120).toFixed(4) + 'deg)';
		traceGlow.setAttribute('x2', (CX + R * sx).toFixed(2));
		traceGlow.setAttribute('y2', (CY - R * c).toFixed(2));
		traceCore.setAttribute('x2', (CX + R * sx).toFixed(2));
		traceCore.setAttribute('y2', (CY - R * c).toFixed(2));

		const labels = staticLabels.slice();
		const marks = staticMarks.slice();
		const ct = plan.t0 + t;
		for (const node of blipNodes) {
			const i = node.idx;
			const tr = node.tr;
			const km = toKm(coursePos(tr, ct));
			const dKm = Math.hypot(km[0], km[1]);
			const p = [CX + km[0] * SCALE, CY - km[1] * SCALE];
			const inside = dKm * SCALE + BLIP_R + 1 < R;
			// The strobe: how long ago the trace crossed this blip's bearing.
			const brg = (Math.atan2(km[0], km[1]) * 180) / Math.PI;
			const since = wrap360(traceAngle(t) - brg) / RATE;
			const flare = inside ? clamp(1 - since / FLARE_S, 0, 1) : 0;
			node.dot.setAttribute('cx', p[0].toFixed(2));
			node.dot.setAttribute('cy', p[1].toFixed(2));
			node.dot.setAttribute('opacity', inside ? '1' : '0');
			node.bloom.setAttribute('cx', p[0].toFixed(2));
			node.bloom.setAttribute('cy', p[1].toFixed(2));
			node.bloom.setAttribute('r', (BLIP_R + 10 * flare).toFixed(2));
			node.bloom.setAttribute('opacity', (0.45 * flare).toFixed(3));
			for (let k = 0; k < DOT_N; k++) {
				const tk = ct - (k + 1) * DOT_STEP;
				const dot = node.dots[k];
				if (tk < 0 || !inside) {
					dot.setAttribute('opacity', '0');
					continue;
				}
				const q = project(coursePos(tr, tk));
				const held = Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5;
				dot.setAttribute('cx', q[0].toFixed(2));
				dot.setAttribute('cy', q[1].toFixed(2));
				dot.setAttribute('opacity', held ? '0' : String([0.42, 0.27, 0.16][k]));
			}
			if (!inside) continue;
			marks.push(boxOf('blip ' + tr.id, 'tr:' + i, p[0], p[1], 2 * (BLIP_R + 1), BLIP_R + 1));
			for (let k = 1; k <= DOT_N; k++) {
				const tk = ct - k * DOT_STEP;
				if (tk < 0) continue;
				const q = project(coursePos(tr, tk));
				if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5) continue;
				marks.push(boxOf(`trail ${k} ${tr.id}`, 'tr:' + i, q[0], q[1], 2 * (DOT_R + 1), DOT_R + 1));
			}
			if (i === targetIdx) {
				// The lock bracket refreshes when the trace comes round to A03: it
				// eases out from a 1.5x rectangle over 0.25 s, as overlay.mjs locks.
				const tp = t - since;
				const e = t <= tp ? 1 : 1 - Math.pow(1 - clamp((t - tp) / 0.25, 0, 1), 3);
				const sc = 1.5 - 0.5 * e;
				bracketEl.setAttribute('d', bracketPath(p[0], p[1], BRACKET_HALF * sc, BRACKET_ARM * sc));
				bracketEl.setAttribute('stroke-opacity', (0.55 + 0.45 * e).toFixed(3));
				const text = tr.id + ' \u00b7 ' + Math.round(dKm) + ' KM';
				tgtLabel.setAttribute('x', (p[0] - RIGHT_GAP).toFixed(2));
				tgtLabel.setAttribute('y', p[1].toFixed(2));
				if (tgtLabel.textContent !== text) tgtLabel.textContent = text;
				const labelBox = boxEnd(
					text,
					'tr:' + i,
					p[0] - RIGHT_GAP,
					p[1],
					textWidth(text),
					LABEL_HALF_H
				);
				labels.push(labelBox);
				marks.push(
					boxOf(
						'bracket ' + tr.id,
						'tr:' + i,
						p[0],
						p[1],
						2 * (BRACKET_HALF + 1.5),
						BRACKET_HALF + 1.5
					)
				);
				// The target's label moves with it: its ink must stay in the disc.
				if (!inRadius(glyphOf(labelBox), R)) {
					throw new Error(`t=${t.toFixed(2)}s: label "${labelBox.name}" lies outside the disc`);
				}
			}
		}

		chainCtl.update(t, [0, 1e18, 1e18, 1e18]);
		readoutCtl.update(t, plan.seconds);

		const collision = firstCollision(labels, marks);
		if (collision) throw new Error(`t=${t.toFixed(2)}s: ${collision}`);
	};
})();
