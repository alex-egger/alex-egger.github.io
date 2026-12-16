// The map scene's page, moved from map.mjs's pageHtml and pageJs: the base layer
// (graticule, land, coast, areas), the sweep, the marks layer (lanes, tracks,
// sites, effectors, target), the ask panels, the caption, the header rule, the
// chain header, the grain and the foot readout, and a render(t) that is a pure
// function of time. The plan arrives on F.plan and the safe area on F.frame just
// before prep runs, so everything the plan and the frame decide is computed at
// the top of prep, not at page load; render(t) then only reads what prep worked
// out, and every frame stays a pure function of its own time.
//
// Three things are named differently here than in map.mjs and draw the same: the
// stage is the runner's #stage, the furniture's classes carry an m- prefix so the
// shared page library's own caption, chain and readout rules (picture.mjs's and
// rts.mjs's geometry, not map.mjs's) never touch them, and the coast arrives as
// longitude and latitude to be projected here, because the projection follows the
// safe area. The furniture still moves by the safe area the way film/README.md
// says: caption and chain down by F.frame.top, the readout up by F.frame.bottom,
// the chart box between the header rule and the foot rule.
//
// The per-frame label check is map.mjs's, message for message: render(t) fills
// the same overlap report and throws when a frame has a conflict, which stops
// the runner the way the old tool stopped before encoding.
'use strict';

(function () {
	const F = window.F;
	const W = F.W;
	const H = F.H;
	const PAD = 44;
	const HEADER_RULE_Y = 75;
	const FOOT_H = 56;
	const NS = 'http://www.w3.org/2000/svg';
	const TYPE_SPEED = 28; // characters a second for typed answers, as overlay.mjs
	const TAIL_N = 9; // segments in a track's tail
	const TAIL_STEP = 0.05; // seconds each segment reaches back
	const LBL_STEP = 48; // a decluttered label steps a line up or down by this
	const LBL_NEAR = 46; // a placed label keeps this much centre distance from another
	const KM_PER_DEG = 111.195; // one degree of latitude in kilometres, mean Earth

	// What the plan and the safe area decide, worked out once, before anything
	// is drawn.
	let S = null;
	let FRAME = null;
	let FPS = 24;
	let FOOT_TOP = 0;
	let BOX = null;
	let WIN = null;
	let MID_LAT = 0;
	let COS_MID = 0;
	let MID_LON = 0;
	let LAT_MAX = 0;
	let FIT = false;
	let SA = false;
	let K_LAT = 0;
	let K_LON = 0;
	let EXTEND = false;
	let EXT_RECT = null;
	let WIN_CLIP = null;

	function init() {
		S = F.plan;
		FRAME = F.frame;
		FPS = S.fps;
		FOOT_TOP = H - FOOT_H - F.frame.bottom;
		// The chart's box: between the header rule and the foot rule, both moved
		// by the safe area. At a safe area of 0 and 0 this is map.mjs's own MAP
		// box.
		BOX = {
			left: 0,
			top: HEADER_RULE_Y + 1 + F.frame.top,
			width: W,
			height: H - FOOT_H - HEADER_RULE_Y - 1 - F.frame.top - F.frame.bottom
		};
		WIN = S.window;
		const latSpan = WIN.lat[1] - WIN.lat[0];
		const lonSpan = WIN.lon[1] - WIN.lon[0];
		MID_LAT = (WIN.lat[0] + WIN.lat[1]) / 2;
		COS_MID = Math.cos((MID_LAT * Math.PI) / 180);
		MID_LON = (WIN.lon[0] + WIN.lon[1]) / 2;
		LAT_MAX = WIN.lat[1];
		// fit: under a safe area the box is smaller than the old chart area, and
		// the one factor is then the largest that lets the whole window into the
		// box, true at the middle latitude, the window centred in the box. The
		// default keeps map.mjs's own layout: the latitude window fills the box
		// height, the longitude window is centred and may run past the box. At a
		// safe area of 0 and 0 the box is the old chart area and fit draws the
		// old chart.
		FIT = S.fit === true && (F.frame.top !== 0 || F.frame.bottom !== 0);
		// The safe-area layout: everything in this file that adapts to the site's
		// own chrome gates on it, so a plain render stays the old tool's pixels.
		SA = F.frame.top !== 0 || F.frame.bottom !== 0;
		K_LAT = FIT
			? Math.min(BOX.height / latSpan, BOX.width / (lonSpan * COS_MID))
			: BOX.height / latSpan;
		K_LON = K_LAT * COS_MID;
		// The window's own rectangle as it projects, inset 1.5 px. Under a safe
		// area the window can project inside the frame, and the land and coast
		// are clipped to this inset rectangle: the rings' straight closing edges
		// lie on the boundary, and the coast stroke would draw them as bright
		// lines through land that merely runs off the charted area.
		const wTopLeft = project([WIN.lon[0], WIN.lat[1]]);
		const wBottomRight = project([WIN.lon[1], WIN.lat[0]]);
		WIN_CLIP = [wTopLeft[0] + 1.5, wTopLeft[1] + 1.5, wBottomRight[0] - 1.5, wBottomRight[1] - 1.5];
		// The rectangle the box shows, in longitude and latitude, grown from the
		// window outwards and never shrunk: a hair of floating-point noise in
		// the box's own edge must not trim the window by a hair's worth of
		// rings. Only fit needs it, and only when the box reaches past the
		// window; the fictional coast never clips, exactly as the old tool drew
		// it unclipped and let the chart's own clip cut it.
		EXTEND = S.fit === true && FIT && !S.coast.fictional;
		EXT_RECT = [
			Math.min(WIN.lon[0], MID_LON - BOX.width / 2 / K_LON),
			Math.max(WIN.lon[1], MID_LON + BOX.width / 2 / K_LON),
			Math.min(WIN.lat[0], MID_LAT - BOX.height / 2 / K_LAT),
			Math.max(WIN.lat[1], MID_LAT + BOX.height / 2 / K_LAT)
		];
	}

	function project(p) {
		return [
			BOX.left + BOX.width / 2 + (p[0] - MID_LON) * K_LON,
			FIT ? BOX.top + BOX.height / 2 + (MID_LAT - p[1]) * K_LAT : BOX.top + (LAT_MAX - p[1]) * K_LAT
		];
	}

	// The old tool drove its frames at six decimals of the frame time; the runner
	// drives at eight. A t that sits on the frame grid snaps to the old value, so
	// frame j is the frame map.mjs captured, byte for byte. A still off the grid
	// is kept exactly as it is given, which is also what the old tool did.
	function canonT(t) {
		const i = Math.round(t * FPS);
		if (Math.abs(t - i / FPS) < 1e-6) return Number((i / FPS).toFixed(6));
		return t;
	}

	function byId(id) {
		return document.getElementById(id);
	}
	function svgEl(tag, attrs, parent) {
		const node = document.createElementNS(NS, tag);
		for (const k in attrs) node.setAttribute(k, attrs[k]);
		parent.appendChild(node);
		return node;
	}
	function degLabel(v, pos, neg) {
		const n = Number(v.toFixed(6));
		return n === 0 ? '0°' : n > 0 ? n + pos : -n + neg;
	}

	// The site's ease-in-out, cubic-bezier(0.65, 0, 0.35, 1), solved for y at x.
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

	// The coast: the rings travel as longitude and latitude, clipped to the
	// window on the node side. With fit the box can reach past the window, and
	// the land is clipped once more to what the box actually shows, so it runs
	// to the box edge the way the old chart's land ran to the frame edge; the
	// clip rect is grown from the window outwards and never shrunk, so a hair
	// of floating-point noise cannot trim the window by a hair's worth of
	// rings. Then the order is coast.mjs's and map.mjs's own: project, drop a
	// ring's repeated last point, Douglas-Peucker at the loader's tolerance,
	// drop specks, round to two decimals. At a safe area of 0 and 0 the extra
	// clip does not run at all, which is what keeps the port byte-exact.
	const EDGES = [
		{ axis: 0, at: 0, keepMin: true },
		{ axis: 0, at: 1, keepMin: false },
		{ axis: 1, at: 0, keepMin: true },
		{ axis: 1, at: 1, keepMin: false }
	];
	function crossing(a, b, e, bound) {
		const t = (bound - a[e.axis]) / (b[e.axis] - a[e.axis]);
		return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
	}
	function clipRing(ring, rect) {
		let poly = ring;
		for (let e = 0; e < 4; e++) {
			if (poly.length === 0) break;
			const edge = EDGES[e];
			const bound = rect[e];
			const out = [];
			for (let i = 0; i < poly.length; i++) {
				const cur = poly[i];
				const prev = poly[(i + poly.length - 1) % poly.length];
				const curIn = edge.keepMin ? cur[edge.axis] >= bound : cur[edge.axis] <= bound;
				const prevIn = edge.keepMin ? prev[edge.axis] >= bound : prev[edge.axis] <= bound;
				if (curIn) {
					if (!prevIn) out.push(crossing(prev, cur, edge, bound));
					out.push(cur);
				} else if (prevIn) {
					out.push(crossing(prev, cur, edge, bound));
				}
			}
			poly = out;
		}
		return poly;
	}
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
			const ax = pts[a][0],
				ay = pts[a][1];
			const bx = pts[b][0],
				by = pts[b][1];
			const dx = bx - ax,
				dy = by - ay;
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
	function coastRings() {
		const out = [];
		for (const ring of S.coast.rings) {
			let poly = ring;
			if (EXTEND) poly = clipRing(poly, EXT_RECT);
			if (poly.length < 4) continue;
			const px = poly.map(project);
			// GeoJSON rings sometimes repeat their first point as the last. A
			// closed ring would give the simplifier a zero-length baseline and
			// collapse to nothing, so the duplicate goes first; the path closes
			// with Z anyway.
			const n = px.length;
			if (n > 1 && px[0][0] === px[n - 1][0] && px[0][1] === px[n - 1][1]) px.pop();
			const simple = simplify(px, S.coast.tol);
			if (simple.length < 3) continue;
			// Area in px: drop specks that would never read.
			let area = 0;
			for (let i = 0; i < simple.length; i++) {
				const a = simple[i];
				const b = simple[(i + 1) % simple.length];
				area += a[0] * b[1] - b[0] * a[1];
			}
			if (Math.abs(area) / 2 < 3) continue;
			out.push(simple.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]));
		}
		return out;
	}

	// The base layer's static markup: graticule, land, coast, the range ring,
	// the sea lanes and the hatched areas. Nothing here moves. With the land
	// filled, the graticule and its labels draw over the land, the way a chart
	// draws its grid on everything; the old unfilled land was 3 percent white,
	// so the old order put the grid under it and told nothing.
	function baseMarkup(rings) {
		const ringPath = rings
			.map((ring) => 'M' + ring.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z')
			.join('');
		const landStyle = S.land ? ' style="fill:' + F.esc(S.land.fill) + ';fill-opacity:1"' : '';
		const coastStyle = S.land
			? ' style="stroke:' + F.esc(S.land.stroke) + ';stroke-opacity:1"'
			: '';
		const land = '<path class="land"' + landStyle + ' d="' + ringPath + '" fill-rule="evenodd"/>';
		const coast =
			'<path class="coast"' + coastStyle + ' d="' + ringPath + '" fill-rule="evenodd"/>';
		let grid = '';
		const gridLabels = [];
		if (S.graticule) {
			const step = S.graticule.step;
			const segs = [];
			for (let lon = Math.ceil(WIN.lon[0] / step) * step; lon <= WIN.lon[1] + 1e-9; lon += step) {
				const x = project([lon, WIN.lat[0]])[0];
				segs.push('M' + x.toFixed(2) + ' ' + BOX.top + 'V' + (BOX.top + BOX.height).toFixed(2));
				if (x > 6 && x < W - 74)
					gridLabels.push({ x: x + 8, y: BOX.top + 22, t: degLabel(lon, '°E', '°W') });
			}
			for (let lat = Math.ceil(WIN.lat[0] / step) * step; lat <= WIN.lat[1] + 1e-9; lat += step) {
				const y = project([WIN.lon[0], lat])[1];
				segs.push('M0 ' + y.toFixed(2) + 'H' + W);
				if (y > BOX.top + 34 && y < FOOT_TOP - 6)
					// Under the safe area the latitude labels sit inside the chart at
					// 96 px: the site's own readout hugs the film's left edge there,
					// and a label at the frame's left edge would sit under it.
					gridLabels.push({ x: SA ? 96 : 8, y: y - 14, t: degLabel(lat, '°N', '°S') });
			}
			grid += '<path class="graticule" d="' + segs.join('') + '"/>';
			grid += gridLabels
				.map(
					(l) =>
						'<text class="geo-label" x="' +
						l.x.toFixed(1) +
						'" y="' +
						l.y.toFixed(1) +
						'">' +
						F.esc(l.t) +
						'</text>'
				)
				.join('');
		}
		let g = '';
		// Under the safe area the land and coast are clipped once more, to the
		// window's own rectangle inset 1.5 px: the rings' straight closing edges
		// lie on that boundary, and the coast stroke would draw them as bright
		// lines through land that merely runs off the charted area. The cost is
		// about a pixel of real coast at the edge. At 0 and 0 the boundary sits
		// outside the frame or is the old chart's own edge, so the old pixels
		// stand.
		const landCoast = SA ? '<g clip-path="url(#mapclip2)">' + land + coast + '</g>' : land + coast;
		if (S.land) {
			g += landCoast + grid;
		} else {
			g += grid + landCoast;
		}
		if (S.range) {
			const site = S.sites.find((st) => st.id === S.range.site);
			const at = project(site.at);
			const r = (S.range.km / KM_PER_DEG) * K_LAT;
			g +=
				'<circle class="range-ring" cx="' +
				at[0].toFixed(2) +
				'" cy="' +
				at[1].toFixed(2) +
				'" r="' +
				r.toFixed(2) +
				'"/>';
		}
		for (const lane of S.lanes) {
			const pts = lane.points.map(project);
			const d = 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L');
			g += '<path class="sea-lane" d="' + d + '"/>';
		}
		for (const area of S.areas) {
			const [ax0, ay0] = project(area.box[0]);
			const [ax1, ay1] = project(area.box[1]);
			const x0 = Math.min(ax0, ax1);
			const x1 = Math.max(ax0, ax1);
			const y0 = Math.min(ay0, ay1);
			const y1 = Math.max(ay0, ay1);
			g +=
				'<rect class="area-fill" x="' +
				x0.toFixed(1) +
				'" y="' +
				y0.toFixed(1) +
				'" width="' +
				(x1 - x0).toFixed(1) +
				'" height="' +
				(y1 - y0).toFixed(1) +
				'"/>' +
				'<rect class="area-frame" x="' +
				x0.toFixed(1) +
				'" y="' +
				y0.toFixed(1) +
				'" width="' +
				(x1 - x0).toFixed(1) +
				'" height="' +
				(y1 - y0).toFixed(1) +
				'"/>' +
				'<text class="map-label area-label" x="' +
				(x0 + 14).toFixed(1) +
				'" y="' +
				(y1 - 12).toFixed(1) +
				'">' +
				F.esc(area.label) +
				'</text>';
		}
		return g;
	}

	const GRAIN =
		'<svg class="grain" width="' +
		W +
		'" height="' +
		H +
		'">' +
		'<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>' +
		'<rect width="' +
		W +
		'" height="' +
		H +
		'" filter="url(#grain)"/></svg>';

	// The chain header: the steps parted by small lime chevrons, centred over the
	// frame on the caption's own line, as picture.mjs draws it and map.mjs drew
	// it. The classes carry the m- prefix because the shared page library keeps
	// its own .chain rules with picture.mjs's geometry, and map.mjs's own
	// numbers (the gap, the chevron, the 26 px top) are the ones drawn here.
	const CHEVRON =
		'<svg class="m-sep" width="12" height="16" viewBox="0 0 9 12"><path d="M1.5 1.5 L7.5 6 L1.5 10.5" fill="none" stroke="' +
		F.LIME +
		'" stroke-width="1.5"/></svg>';

	function chainEl() {
		if (!S.chain) return null;
		const el = document.createElement('div');
		el.className = 'm-chain';
		el.id = 'chain';
		const parts = [];
		S.chain.steps.forEach((step, i) => {
			if (i > 0) parts.push(CHEVRON);
			parts.push('<span class="m-step">' + F.esc(step) + '</span>');
		});
		el.innerHTML = parts.join('');
		el.style.top = 26 + F.frame.top + 'px';
		return el;
	}

	function readoutEl() {
		if (!S.readout) return null;
		const el = document.createElement('div');
		el.className = 'm-readout';
		el.innerHTML =
			'<span id="readout-left">TRACKS <b>' +
			S.readout.tracks +
			'</b> · SENSORS <b>' +
			S.readout.sensors +
			'</b> · EFFECTORS <b>' +
			S.readout.effectors +
			'</b></span><span id="readout-task">TASK <b id="taskfig">' +
			S.readout.task[0] +
			'%</b></span>';
		el.style.bottom = F.frame.bottom + 'px';
		return el;
	}

	// The marks. TRACKS are the moving contacts, in file order; STATICS are the
	// fixed labels (sites, effectors) with their boxes; STATIC_LABELS is every
	// fixed text label, as a check box; STATIC_MARKS are the fixed symbols.
	const TRACKS = [];
	const STATICS = [];
	const STATIC_LABELS = [];
	const STATIC_MARKS = [];
	const ASKS = [];
	let TARGET = null;
	let SWEEP_EL = null;
	const SITES_BY_ID = {};
	let TRACKS_G = null;
	const __overlaps = [];

	const labelWidths = {};
	function labelWidth(text, el) {
		if (labelWidths[text] !== undefined) return labelWidths[text];
		const w = el.getComputedTextLength();
		labelWidths[text] = w;
		return w;
	}

	function textBox(name, x0, x1, cy, owner, group) {
		return {
			name: name,
			x0: x0,
			x1: x1,
			y0: cy - 13,
			y1: cy + 13,
			cy: cy,
			owner: owner,
			group: group === undefined ? null : group
		};
	}
	function rectBox(name, r, owner) {
		return {
			name: name,
			x0: r.left,
			x1: r.right,
			y0: r.top,
			y1: r.bottom,
			cy: (r.top + r.bottom) / 2,
			owner: owner,
			group: null
		};
	}

	function buildLanes() {
		const lanesG = svgEl('g', { id: 'g-lanes' }, TRACKS_G);
		for (const tr of S.tracks) {
			if (tr.kind !== 'ship') continue;
			const a = project(tr.from),
				b = project(tr.to);
			svgEl(
				'line',
				{
					x1: a[0].toFixed(2),
					y1: a[1].toFixed(2),
					x2: b[0].toFixed(2),
					y2: b[1].toFixed(2),
					class: 'lane'
				},
				lanesG
			);
		}
	}

	function buildTrack(tr, index) {
		const g = svgEl('g', {}, TRACKS_G);
		const tails = [];
		for (let k = 0; k < TAIL_N; k++) {
			tails.push(
				svgEl(
					'path',
					{
						fill: 'none',
						stroke: '#ffffff',
						'stroke-width': tr.kind === 'ship' ? 1.6 : 1.2,
						'stroke-opacity': 0
					},
					g
				)
			);
		}
		const dot = svgEl('circle', { r: tr.kind === 'ship' ? 4 : 2.6, fill: '#ffffff' }, g);
		const label = svgEl('text', { class: 'map-label', 'dominant-baseline': 'central' }, g);
		label.textContent = tr.id;
		TRACKS.push({
			id: tr.id,
			kind: tr.kind,
			from: project(tr.from),
			to: project(tr.to),
			start: tr.start,
			end: tr.end,
			dot: dot,
			tails: tails,
			label: label,
			labelW: 0,
			index: index
		});
	}

	function trackPos(node, t) {
		if (t <= node.start) return node.from;
		if (t >= node.end) return node.to;
		const u = easeInOut((t - node.start) / (node.end - node.start));
		return [
			node.from[0] + (node.to[0] - node.from[0]) * u,
			node.from[1] + (node.to[1] - node.from[1]) * u
		];
	}

	function siteMark(site) {
		const g = svgEl('g', {}, TRACKS_G);
		const at = project(site.at);
		if (site.kind === 'radar') {
			svgEl(
				'circle',
				{ cx: at[0], cy: at[1], r: 11, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 },
				g
			);
			svgEl('circle', { cx: at[0], cy: at[1], r: 3.5, fill: '#ffffff' }, g);
		} else if (site.kind === 'port') {
			svgEl(
				'rect',
				{
					x: at[0] - 6.5,
					y: at[1] - 6.5,
					width: 13,
					height: 13,
					fill: 'none',
					stroke: '#ffffff',
					'stroke-width': 2
				},
				g
			);
		} else {
			svgEl(
				'path',
				{
					d:
						'M' +
						(at[0] - 8) +
						' ' +
						(at[1] - 8) +
						'L' +
						(at[0] + 8) +
						' ' +
						(at[1] + 8) +
						'M' +
						(at[0] + 8) +
						' ' +
						(at[1] - 8) +
						'L' +
						(at[0] - 8) +
						' ' +
						(at[1] + 8),
					fill: 'none',
					stroke: '#ffffff',
					'stroke-width': 2
				},
				g
			);
		}
		const label = svgEl('text', { class: 'map-label', 'dominant-baseline': 'central' }, g);
		label.textContent = site.id;
		label.setAttribute('x', (at[0] + site.labelDx).toFixed(2));
		label.setAttribute('y', (at[1] + site.labelDy).toFixed(2));
		const node = { id: site.id, at: at, label: label, labelW: 0, owner: 'site:' + site.id };
		STATICS.push(node);
		SITES_BY_ID[site.id] = node;
		const h = site.kind === 'radar' ? 11 : site.kind === 'port' ? 6.5 : 8;
		STATIC_MARKS.push({
			name: 'mark ' + site.id,
			owner: node.owner,
			x0: at[0] - h,
			x1: at[0] + h,
			y0: at[1] - h,
			y1: at[1] + h,
			cy: at[1]
		});
	}

	function buildEffector(ef) {
		const g = svgEl('g', {}, TRACKS_G);
		const at = project(ef.at);
		svgEl('rect', { x: at[0] - 6.5, y: at[1] - 6.5, width: 13, height: 13, fill: '#dff140' }, g);
		const label = svgEl(
			'text',
			{ class: 'map-label eff-label', 'dominant-baseline': 'central' },
			g
		);
		label.textContent = ef.id;
		label.setAttribute('x', (at[0] + ef.labelDx).toFixed(2));
		label.setAttribute('y', (at[1] + ef.labelDy).toFixed(2));
		const owner = 'eff:' + ef.id;
		STATICS.push({ id: ef.id, at: at, label: label, labelW: 0, owner: owner });
		STATIC_MARKS.push({
			name: 'mark ' + ef.id,
			owner: owner,
			x0: at[0] - 6.5,
			x1: at[0] + 6.5,
			y0: at[1] - 6.5,
			y1: at[1] + 6.5,
			cy: at[1]
		});
		if (ef.ask) {
			const panel = document.createElement('div');
			panel.className = 'ask';
			const cut = ef.ask.prompt.lastIndexOf('[');
			const head = cut < 0 ? ef.ask.prompt : ef.ask.prompt.slice(0, cut);
			const keys = cut < 0 ? '' : ef.ask.prompt.slice(cut);
			panel.innerHTML =
				'<div><span class="q"></span><span class="keys"></span><span class="ans"></span></div><div class="res"></div>';
			panel.querySelector('.q').textContent = head;
			panel.querySelector('.keys').textContent = keys;
			panel.querySelector('.res').textContent = ef.ask.result;
			byId('panels').appendChild(panel);
			ASKS.push({
				id: ef.id,
				at: ef.ask.at,
				answer: ef.ask.answer,
				side: ef.ask.side,
				panel: panel,
				ans: panel.querySelector('.ans'),
				res: panel.querySelector('.res'),
				eff: at,
				shown: -1,
				owner: owner
			});
		}
	}

	function bracketPath(cx, cy, h, a) {
		cx = Number(cx);
		cy = Number(cy);
		h = Number(h);
		a = Number(a);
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

	function buildTarget(tg, trackIndex) {
		const g = svgEl('g', { id: 'g-target' }, TRACKS_G);
		const h = 24,
			a = 15;
		const brackets = svgEl(
			'path',
			{ d: '', fill: 'none', stroke: '#dff140', 'stroke-width': 3, 'stroke-opacity': 0 },
			g
		);
		const dot = svgEl('circle', { r: 2, fill: '#dff140', opacity: 0 }, g);
		const label = svgEl(
			'text',
			{
				class: 'map-label tgt-label',
				'text-anchor': 'middle',
				'dominant-baseline': 'central',
				opacity: 0
			},
			g
		);
		label.textContent = tg.label;
		const rangeEl = svgEl(
			'text',
			{
				class: 'range-readout',
				'text-anchor': 'middle',
				'dominant-baseline': 'central',
				opacity: 0
			},
			g
		);
		TARGET = {
			trackIndex: trackIndex,
			at: tg.at,
			rangeKm: tg.range,
			h: h,
			a: a,
			brackets: brackets,
			dot: dot,
			label: label,
			rangeEl: rangeEl,
			labelW: 0,
			rangeW: 0,
			owner: 'target'
		};
	}

	// What a group of gathered tracks is called: the first track of the group
	// plus a count; a lone track keeps its own name.
	function clusterText(i, find, gSize, gLeader) {
		if (!gSize) return TRACKS[i].id;
		const root = find(i);
		if (gSize[root] > 1) return TRACKS[gLeader[root]].id + ' +' + (gSize[root] - 1);
		return TRACKS[i].id;
	}

	// A label sits to the right of its mark, or to the left when told to.
	function labelBox(node, p, gap, dy, left) {
		const x0 = left ? p[0] - gap - node.labelW : p[0] + gap;
		return { x0: x0, x1: x0 + node.labelW, cy: p[1] + dy };
	}

	function placeLabel(node, p, gap, dy, left) {
		const box = labelBox(node, p, gap, dy, left);
		node.label.setAttribute('x', box.x0.toFixed(2));
		node.label.setAttribute('text-anchor', 'start');
		node.label.setAttribute('y', box.cy.toFixed(2));
	}

	function collidesLabel(box, placed) {
		for (const o of placed) {
			if (box.x0 < o.x1 + 2 && o.x0 < box.x1 + 2 && Math.abs(box.cy - o.cy) < LBL_NEAR) return true;
		}
		return false;
	}
	function overlapsMark(box, marks, exempt) {
		for (const m of marks) {
			if (exempt(m)) continue;
			if (box.x0 < m.x1 && m.x0 < box.x1 && box.cy - 13 < m.y1 && m.y0 < box.cy + 13) return m;
		}
		return null;
	}

	// Each track label keeps its place unless something stands in it, then steps
	// a line up or down, on either side of its dot, until it is clear of other
	// labels and of marks that are not its own group's. The walk is greedy in a
	// fixed order, so the same moment always lays out the same way.
	function declutter(node, p, gap, placed, marks, exempt) {
		// A candidate is dropped when it would sit outside the chart's own band:
		// labels may not drift into the clipped header or footer.
		const fits = (box) => box.cy - 13 >= BOX.top + 14 && box.cy + 13 <= FOOT_TOP - 14;
		const tryPlace = (dy, left) => {
			const box = labelBox(node, p, gap, dy, left);
			if (!fits(box)) return null;
			if (collidesLabel(box, placed)) return null;
			if (overlapsMark(fullBox(box, node.id, node.index, null), marks, exempt)) return null;
			return { dy: dy, left: left };
		};
		let spot = tryPlace(0, false) || tryPlace(0, true);
		if (spot) return spot;
		for (let k = 1; k <= 9; k++) {
			spot =
				tryPlace(-LBL_STEP * k, false) ||
				tryPlace(-LBL_STEP * k, true) ||
				tryPlace(LBL_STEP * k, false) ||
				tryPlace(LBL_STEP * k, true);
			if (spot) return spot;
		}
		return { dy: 0, left: false };
	}

	// The same walk, strict: null when no seat is free, so a static label can
	// try its next anchor along its line or ring instead of sitting on
	// something.
	function declutterStrict(node, p, gap, placed, marks, exempt) {
		const fits = (box) => box.cy - 13 >= BOX.top + 14 && box.cy + 13 <= FOOT_TOP - 14;
		const tryPlace = (dy, left) => {
			const box = labelBox(node, p, gap, dy, left);
			if (!fits(box)) return null;
			if (collidesLabel(box, placed)) return null;
			if (overlapsMark(fullBox(box, node.id, node.owner, null), marks, exempt)) return null;
			return { dy: dy, left: left };
		};
		let spot = tryPlace(0, false) || tryPlace(0, true);
		if (spot) return spot;
		for (let k = 1; k <= 9; k++) {
			spot =
				tryPlace(-LBL_STEP * k, false) ||
				tryPlace(-LBL_STEP * k, true) ||
				tryPlace(LBL_STEP * k, false) ||
				tryPlace(LBL_STEP * k, true);
			if (spot) return spot;
		}
		return null;
	}

	function fullBox(box, name, owner, group) {
		return {
			name: name,
			x0: box.x0,
			x1: box.x1,
			y0: box.cy - 13,
			y1: box.cy + 13,
			cy: box.cy,
			owner: owner,
			group: group
		};
	}

	// The static labels the scene adds itself: the lanes' names on the midpoint
	// of their longest segment, the range ring's figure on the ring. Each takes
	// the first seat along its line that nothing else holds, at any frame of the
	// clip, and if no seat is free it keeps the first anchor and the frame check
	// names the conflict, as the old tool would.
	const LANE_FRACTIONS = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];
	const RING_BEARINGS = [0, 45, 315, 90, 270, 135, 225, 180];
	function placeStaticLabel(node, anchors, placed, marks) {
		for (const p of anchors) {
			const spot = declutterStrict(node, p, 14, placed, marks, () => false);
			if (spot) {
				placeLabel(node, p, 14, spot.dy, spot.left);
				return true;
			}
		}
		placeLabel(node, anchors[0], 14, 0, false);
		return false;
	}

	// Where the moving dots travel, sampled at every frame the clip renders,
	// with room for the dot itself; the target's own track carries room for its
	// frame and its readouts too. These are the seats a static label may not
	// take.
	function sampledMarks() {
		const boxes = [];
		const total = Math.max(1, Math.round(S.seconds * FPS));
		for (const node of TRACKS) {
			const isTgt = TARGET !== null && TARGET.trackIndex === node.index;
			const r = (node.kind === 'ship' ? 5 : 3.6) + 2;
			const px = isTgt ? 74 : 0;
			const up = isTgt ? 58 : 0;
			const dn = isTgt ? 62 : 0;
			for (let i = 0; i <= total; i++) {
				const p = trackPos(node, i / FPS);
				boxes.push({
					name: 'sample ' + node.id,
					owner: 'sample',
					x0: p[0] - r - px,
					x1: p[0] + r + px,
					y0: p[1] - r - up,
					y1: p[1] + r + dn,
					cy: p[1]
				});
			}
		}
		return boxes;
	}

	function prepare() {
		// Fixed labels: measured with the real font, boxed once.
		for (const st of STATICS) {
			st.labelW = st.label.getComputedTextLength();
			const x0 = Number(st.label.getAttribute('x'));
			const cy = Number(st.label.getAttribute('y'));
			st.box = { x0: x0, x1: x0 + st.labelW, cy: cy };
			STATIC_LABELS.push(textBox(st.id, x0, x0 + st.labelW, cy, st.owner));
		}
		const areaLabels = byId('base').querySelectorAll('.area-label');
		for (let a = 0; a < areaLabels.length; a++) {
			const el = areaLabels[a];
			const x0a = Number(el.getAttribute('x'));
			const cya = Number(el.getAttribute('y'));
			const wa = el.getComputedTextLength();
			STATIC_LABELS.push(textBox('area ' + (a + 1), x0a, x0a + wa, cya, 'area'));
		}
		const cap = document.querySelector('.m-caption');
		if (cap) STATIC_LABELS.push(rectBox('caption', cap.getBoundingClientRect(), 'caption'));
		const chain = byId('chain');
		if (chain) STATIC_LABELS.push(rectBox('chain', chain.getBoundingClientRect(), 'chain'));
		const roL = byId('readout-left');
		if (roL) STATIC_LABELS.push(rectBox('readout', roL.getBoundingClientRect(), 'readout'));
		const roT = byId('readout-task');
		if (roT) STATIC_LABELS.push(rectBox('task', roT.getBoundingClientRect(), 'task'));
		// The ask panels: on the side the cue asks for, clamped into the frame.
		// Measured with the answer fully typed, so the box is the final one.
		for (const ask of ASKS) {
			ask.ans.textContent = ask.answer;
			const w = ask.panel.offsetWidth,
				h = ask.panel.offsetHeight;
			let left, top;
			if (ask.side === 'right') {
				left = ask.eff[0] + 20;
				top = ask.eff[1] - h / 2;
			} else if (ask.side === 'left') {
				left = ask.eff[0] - 20 - w;
				top = ask.eff[1] - h / 2;
			} else if (ask.side === 'above') {
				left = ask.eff[0] - w / 2;
				top = ask.eff[1] - 20 - h;
			} else {
				left = ask.eff[0] - w / 2;
				top = ask.eff[1] + 20;
			}
			left = F.clamp(left, 8, W - w - 8);
			top = F.clamp(top, BOX.top + 6, FOOT_TOP - h - 6);
			ask.panel.style.left = left.toFixed(2) + 'px';
			ask.panel.style.top = top.toFixed(2) + 'px';
			ask.ans.textContent = '';
			ask.panelBox = {
				name: 'ask ' + ask.id,
				x0: left,
				x1: left + w,
				y0: top,
				y1: top + h,
				cy: top + h / 2,
				owner: ask.owner,
				group: null
			};
			// Remember where the panel stands, as three label-height lines, so
			// track labels can keep clear of it.
			ask.boxX0 = left;
			ask.boxX1 = left + w;
			ask.boxYs = [top + 13, top + h / 2, top + h - 13];
		}

		// The graticule's labels are furniture. When the safe area squeezes the
		// chart, one can land on a site's mark or label, on an ask panel, or on
		// a dot that rests near the top of the window; the old tool never
		// framed, so it never met the case. A label that has nowhere clear to
		// sit is dropped. At a safe area of 0 and 0 nothing collides and nothing
		// is dropped, which is what keeps the port's frames the old tool's.
		const occupied = STATICS.map((st) => st.box);
		for (const b of STATIC_LABELS) occupied.push({ x0: b.x0, x1: b.x1, cy: b.cy });
		for (const pn of ASKS) {
			if (pn.boxX0 === undefined) continue;
			for (const cy of pn.boxYs) occupied.push({ x0: pn.boxX0, x1: pn.boxX1, cy: cy });
		}
		const occupiedMarks = STATIC_MARKS.concat(sampledMarks());
		const geoLabels = byId('base').querySelectorAll('.geo-label');
		for (let gI = 0; gI < geoLabels.length; gI++) {
			const gEl = geoLabels[gI];
			const x0g = Number(gEl.getAttribute('x'));
			const cyg = Number(gEl.getAttribute('y'));
			const wg = gEl.getComputedTextLength();
			// The same rect test the frame check runs, not the declutter's looser
			// centre-distance test: a label that the check would pass stays.
			const box = { x0: x0g, x1: x0g + wg, y0: cyg - 13, y1: cyg + 13 };
			let clear = true;
			for (const o of occupied) {
				if (box.x0 < o.x1 + 2 && o.x0 < box.x1 + 2 && box.y0 < o.cy + 15 && o.cy - 15 < box.y1) {
					clear = false;
					break;
				}
			}
			if (clear) {
				for (const m of occupiedMarks) {
					if (box.x0 < m.x1 && m.x0 < box.x1 && box.y0 < m.y1 && m.y0 < box.y1) {
						clear = false;
						break;
					}
				}
			}
			if (clear) {
				STATIC_LABELS.push(textBox('grid ' + gEl.textContent, x0g, x0g + wg, cyg, 'grid'));
			} else {
				gEl.remove();
			}
		}

		// The lanes' names and the ring's figure: measured, then seated. The
		// placed list is everything fixed so far, the marks list adds where the
		// dots travel; a lane label tries seats along its longest segment, the
		// ring label seats around the ring, north first.
		const placed = STATICS.map((st) => st.box);
		for (const b of STATIC_LABELS) placed.push({ x0: b.x0, x1: b.x1, cy: b.cy });
		for (const pn of ASKS) {
			if (pn.boxX0 === undefined) continue;
			for (const cy of pn.boxYs) placed.push({ x0: pn.boxX0, x1: pn.boxX1, cy: cy });
		}
		const marks = STATIC_MARKS.concat(sampledMarks());
		S.lanes.forEach((lane, li) => {
			const el = byId('lane-label-' + li);
			const node = {
				id: lane.label,
				owner: 'lane:' + li,
				label: el,
				labelW: el.getComputedTextLength()
			};
			const pts = lane.points.map(project);
			let best = 0;
			for (let j = 0; j + 1 < pts.length; j++) {
				const l0 = Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]);
				const l1 = Math.hypot(pts[best + 1][0] - pts[best][0], pts[best + 1][1] - pts[best][1]);
				if (l0 > l1) best = j;
			}
			const a = pts[best],
				b = pts[best + 1];
			const anchors = LANE_FRACTIONS.map((f) => [
				a[0] + (b[0] - a[0]) * f,
				a[1] + (b[1] - a[1]) * f
			]);
			placeStaticLabel(node, anchors, placed, marks);
			const x0 = Number(el.getAttribute('x'));
			const cy = Number(el.getAttribute('y'));
			STATIC_LABELS.push(textBox('lane ' + lane.label, x0, x0 + node.labelW, cy, node.owner));
			placed.push({ x0: x0, x1: x0 + node.labelW, cy: cy });
		});
		if (S.range) {
			const el = byId('range-label');
			const node = {
				id: S.range.km + ' KM',
				owner: 'range',
				label: el,
				labelW: el.getComputedTextLength()
			};
			const site = S.sites.find((st) => st.id === S.range.site);
			const at = project(site.at);
			const r = (S.range.km / KM_PER_DEG) * K_LAT;
			const anchors = RING_BEARINGS.map((b) => {
				const rad = (b * Math.PI) / 180;
				return [at[0] + r * Math.sin(rad), at[1] - r * Math.cos(rad)];
			});
			placeStaticLabel(node, anchors, placed, marks);
			const x0 = Number(el.getAttribute('x'));
			const cy = Number(el.getAttribute('y'));
			STATIC_LABELS.push(textBox('range ' + S.range.km, x0, x0 + node.labelW, cy, node.owner));
		}
		// The target's name is measured here, with the real font, so the first
		// locked frame already knows how wide its label is. The old tool
		// measured it inside the first locked frame's render, and a label that
		// sat next to the target on that exact frame walked over a seat that was
		// still marked empty.
		if (TARGET !== null) TARGET.labelW = TARGET.label.getComputedTextLength();
		return true;
	}

	function render(t) {
		t = canonT(t);
		__overlaps.length = 0;
		// The sweep turns about its radar site, from its start bearing.
		if (SWEEP_EL) {
			const start = S.sweep.start === undefined ? 0 : S.sweep.start;
			SWEEP_EL.style.transform =
				'rotate(' + ((start + (t / S.sweep.period) * 360) % 360).toFixed(3) + 'deg)';
		}

		const pos = [];
		for (let i = 0; i < TRACKS.length; i++) pos.push(trackPos(TRACKS[i], t));

		// Collapsed labels: tracks within collapseRadius of each other share one
		// name, the first track of the group plus a count. Union-find over the
		// pairwise distances.
		let find = null,
			gSize = null,
			gLeader = null,
			roots = null;
		if (S.labels === 'collapse' && TRACKS.length > 1) {
			const parent = [];
			for (let pi = 0; pi < TRACKS.length; pi++) parent.push(pi);
			find = (x) => {
				while (parent[x] !== x) x = parent[x];
				return x;
			};
			const reach = S.collapseRadius * S.collapseRadius;
			for (let a = 0; a < TRACKS.length; a++) {
				for (let b = a + 1; b < TRACKS.length; b++) {
					const dx = pos[a][0] - pos[b][0],
						dy = pos[a][1] - pos[b][1];
					if (dx * dx + dy * dy <= reach) parent[find(a)] = find(b);
				}
			}
			gSize = {};
			gLeader = {};
			roots = [];
			for (let pj = 0; pj < TRACKS.length; pj++) {
				const root = find(pj);
				roots.push(root);
				gSize[root] = (gSize[root] || 0) + 1;
				if (gLeader[root] === undefined || pj < gLeader[root]) gLeader[root] = pj;
			}
		}

		// What the labels have to keep clear of: the fixed labels (sites, areas,
		// the graticule row, caption, chain, readout, lanes, range), the ask
		// panels, then the target's frame, label and readout while it is on.
		const placed = [];
		for (const st of STATICS) placed.push(st.box);
		for (const b of STATIC_LABELS) placed.push({ x0: b.x0, x1: b.x1, cy: b.cy });
		for (const pn of ASKS) {
			if (pn.boxX0 === undefined) continue;
			for (const cy of pn.boxYs) placed.push({ x0: pn.boxX0, x1: pn.boxX1, cy: cy });
		}
		const tgt = TARGET;
		const tActive = tgt !== null && t >= tgt.at;
		const tgtPos = tgt ? pos[tgt.trackIndex] : null;
		if (tActive) {
			placed.push({ x0: tgtPos[0] - tgt.h, x1: tgtPos[0] + tgt.h, cy: tgtPos[1] - tgt.h });
			placed.push({ x0: tgtPos[0] - tgt.h, x1: tgtPos[0] + tgt.h, cy: tgtPos[1] + tgt.h });
			placed.push({
				x0: tgtPos[0] - tgt.labelW / 2,
				x1: tgtPos[0] + tgt.labelW / 2,
				cy: tgtPos[1] - tgt.h - 14
			});
			// The readout's seat takes its string's real width: the old tool
			// sized it at 58 px, which covers its own short ranges and still
			// covers a longer one, so the seat is the wider of the two.
			const rrStr =
				(
					tgt.rangeKm[0] +
					(tgt.rangeKm[1] - tgt.rangeKm[0]) *
						F.clamp((t - tgt.at) / Math.max(S.seconds - tgt.at, 1e-6), 0, 1)
				).toFixed(1) + ' km';
			const rwHalf = Math.max(58, labelWidth(rrStr, tgt.rangeEl) / 2);
			placed.push({ x0: tgtPos[0] - rwHalf, x1: tgtPos[0] + rwHalf, cy: tgtPos[1] + tgt.h + 22 });
		}

		// The frame's labels and every mark, for the overlap report.
		const frameLabels = STATIC_LABELS.slice();
		const marks = STATIC_MARKS.slice();
		for (let di = 0; di < TRACKS.length; di++) {
			const dq = pos[di];
			const r = TRACKS[di].kind === 'ship' ? 5 : 3.6;
			marks.push({
				name: 'dot ' + TRACKS[di].id,
				owner: di,
				group: roots ? roots[di] : null,
				x0: dq[0] - r,
				x1: dq[0] + r,
				y0: dq[1] - r,
				y1: dq[1] + r,
				cy: dq[1]
			});
		}
		if (tActive) {
			marks.push({
				name: 'mark target frame',
				owner: 'target',
				group: null,
				x0: tgtPos[0] - tgt.h - 1.5,
				x1: tgtPos[0] + tgt.h + 1.5,
				y0: tgtPos[1] - tgt.h - 1.5,
				y1: tgtPos[1] + tgt.h + 1.5,
				cy: tgtPos[1]
			});
		}
		function exemptFor(owner, group) {
			return (m) => {
				if (m.owner === owner) return true;
				if (owner === 'target' && m.owner === 'target') return true;
				if (
					typeof owner === 'number' &&
					typeof m.owner === 'number' &&
					group !== null &&
					m.group === group
				)
					return true;
				return false;
			};
		}

		for (let i = 0; i < TRACKS.length; i++) {
			const node = TRACKS[i];
			const p = pos[i];
			// An air track is on the picture only once it has launched; a ship
			// rests at its start point from the first frame.
			const airborne = node.kind !== 'air' || t >= node.start;
			node.dot.setAttribute('cx', p[0].toFixed(2));
			node.dot.setAttribute('cy', p[1].toFixed(2));
			node.dot.setAttribute('opacity', airborne ? '1' : '0');
			// The tail: short strokes back along where the dot has just been,
			// fading as they go. Off the moving part of the path they collapse
			// to nothing.
			const moving = airborne && t > node.start && t < node.end;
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
					moving ? ((1 - (k + 1) / (TAIL_N + 1)) * 0.5).toFixed(3) : '0'
				);
			}
			let text = clusterText(i, find, gSize, gLeader);
			const group = roots ? roots[i] : null;
			if (gSize) {
				const iroot = find(i);
				if (gSize[iroot] > 1 && gLeader[iroot] !== i) text = null;
			}
			// While the frame holds the track, its name is carried above the
			// frame.
			if (!airborne || text === null || (tActive && i === tgt.trackIndex)) {
				node.label.setAttribute('opacity', '0');
			} else {
				if (node.label.textContent !== text) node.label.textContent = text;
				node.labelW = labelWidth(text, node.label);
				const exempt = exemptFor(i, group);
				const spot = declutter(node, p, 14, placed, marks, exempt);
				placeLabel(node, p, 14, spot.dy, spot.left);
				const full = fullBox(labelBox(node, p, 14, spot.dy, spot.left), node.id, i, group);
				placed.push({ x0: full.x0, x1: full.x1, cy: full.cy });
				frameLabels.push(full);
				node.label.setAttribute('opacity', '1');
			}
		}

		if (tgt) {
			const tp = tgtPos;
			if (tActive) {
				// Lock-on: from a 1.5x frame centred on the dot, easing out onto
				// it, as overlay.mjs draws it.
				const pk = F.clamp((t - tgt.at) / 0.25, 0, 1);
				const e = 1 - Math.pow(1 - pk, 3);
				const sc = 1.5 - 0.5 * e;
				tgt.brackets.setAttribute(
					'd',
					bracketPath(
						tp[0].toFixed(2),
						tp[1].toFixed(2),
						(tgt.h * sc).toFixed(2),
						(tgt.a * sc).toFixed(2)
					)
				);
				tgt.brackets.setAttribute('stroke-opacity', (0.55 + 0.45 * e).toFixed(3));
				tgt.dot.setAttribute('cx', tp[0].toFixed(2));
				tgt.dot.setAttribute('cy', tp[1].toFixed(2));
				tgt.dot.setAttribute('opacity', '1');
				const name = clusterText(tgt.trackIndex, find, gSize, gLeader);
				if (tgt.label.textContent !== name) tgt.label.textContent = name;
				tgt.labelW = labelWidth(name, tgt.label);
				tgt.label.setAttribute('x', tp[0].toFixed(2));
				tgt.label.setAttribute('y', (tp[1] - tgt.h - 16).toFixed(2));
				tgt.label.setAttribute('opacity', F.clamp((t - tgt.at - 0.25) / 0.12, 0, 1).toFixed(3));
				const rr =
					tgt.rangeKm[0] +
					(tgt.rangeKm[1] - tgt.rangeKm[0]) *
						F.clamp((t - tgt.at) / Math.max(S.seconds - tgt.at, 1e-6), 0, 1);
				tgt.rangeEl.textContent = rr.toFixed(1) + ' km';
				tgt.rangeW = labelWidth(rr.toFixed(1) + ' km', tgt.rangeEl);
				tgt.rangeEl.setAttribute('x', tp[0].toFixed(2));
				tgt.rangeEl.setAttribute('y', (tp[1] + tgt.h + 22).toFixed(2));
				tgt.rangeEl.setAttribute('opacity', F.clamp((t - tgt.at - 0.25) / 0.12, 0, 1).toFixed(3));
				frameLabels.push(
					textBox(
						'target',
						tp[0] - tgt.labelW / 2,
						tp[0] + tgt.labelW / 2,
						tp[1] - tgt.h - 16,
						'target'
					)
				);
				frameLabels.push(
					textBox(
						'range',
						tp[0] - tgt.rangeW / 2,
						tp[0] + tgt.rangeW / 2,
						tp[1] + tgt.h + 22,
						'target'
					)
				);
			} else {
				tgt.brackets.setAttribute('stroke-opacity', '0');
				tgt.dot.setAttribute('opacity', '0');
				tgt.label.setAttribute('opacity', '0');
				tgt.rangeEl.setAttribute('opacity', '0');
			}
		}

		for (const ask of ASKS) {
			ask.panel.style.opacity = F.clamp((t - ask.at) / 0.15, 0, 1).toFixed(3);
			// The answer types on from 0.7 s after the panel, then the result
			// follows.
			const typeT = ask.at + 0.7;
			const chars = F.clamp(Math.floor((t - typeT) * TYPE_SPEED), 0, ask.answer.length);
			if (chars !== ask.shown) {
				ask.ans.textContent = ask.answer.slice(0, chars);
				ask.shown = chars;
			}
			ask.res.style.opacity = F.clamp(
				(t - (typeT + ask.answer.length / TYPE_SPEED + 0.4)) / 0.15,
				0,
				1
			).toFixed(3);
			if (ask.panelBox) frameLabels.push(JSON.parse(JSON.stringify(ask.panelBox)));
		}

		if (S.readout) {
			const t0 = S.readout.task[0],
				t1 = S.readout.task[1];
			byId('taskfig').textContent = Math.round(t0 + (t1 - t0) * F.clamp(t / S.seconds, 0, 1)) + '%';
		}

		// The chain header: muted until its time, lime while it is the current
		// step, white once the next one has taken over. The whole line arrives
		// at the first time and stays.
		if (S.chain) {
			const chainEl2 = byId('chain');
			const steps = chainEl2.querySelectorAll('.m-step');
			chainEl2.style.opacity = F.clamp((t - S.chain.at[0]) / 0.15, 0, 1).toFixed(3);
			for (let chi = 0; chi < steps.length; chi++) {
				let cls = 'm-step';
				if (t >= S.chain.at[chi]) {
					cls += chi === steps.length - 1 || t < S.chain.at[chi + 1] ? ' cur' : ' past';
				}
				if (steps[chi].className !== cls) steps[chi].className = cls;
			}
		}

		// The overlap report: any two labels that touch, or any label sitting on
		// a mark that is not its own, is named here and treated as an error. A
		// few px of grace pad the label boxes; marks are exact.
		function boxText(b) {
			return (
				'(' +
				b.x0.toFixed(0) +
				'..' +
				b.x1.toFixed(0) +
				', ' +
				b.y0.toFixed(0) +
				'..' +
				b.y1.toFixed(0) +
				')'
			);
		}
		for (let li = 0; li < frameLabels.length; li++) {
			const A = frameLabels[li];
			for (let lj = li + 1; lj < frameLabels.length; lj++) {
				const B = frameLabels[lj];
				if (A.x0 < B.x1 + 2 && B.x0 < A.x1 + 2 && A.y0 < B.y1 + 2 && B.y0 < A.y1 + 2)
					__overlaps.push(
						't=' +
							t.toFixed(2) +
							': label "' +
							A.name +
							'" ' +
							boxText(A) +
							' overlaps label "' +
							B.name +
							'" ' +
							boxText(B)
					);
			}
			for (const M of marks) {
				if (M.owner === A.owner) continue;
				if (
					typeof M.owner === 'number' &&
					typeof A.owner === 'number' &&
					M.group !== null &&
					M.group === A.group
				)
					continue;
				if (A.x0 < M.x1 && M.x0 < A.x1 && A.y0 < M.y1 && M.y0 < A.y1)
					__overlaps.push(
						't=' +
							t.toFixed(2) +
							': label "' +
							A.name +
							'" ' +
							boxText(A) +
							' covers mark "' +
							M.name +
							'" ' +
							boxText(M)
					);
			}
		}
		if (__overlaps.length) throw new Error(overlapFailure(__overlaps));
	}

	function overlapFailure(all) {
		const shown = all.slice(0, 20).join('\n');
		const more = all.length > 20 ? '\n... and ' + (all.length - 20) + ' more' : '';
		return (
			'the chart has ' +
			all.length +
			' label conflict' +
			(all.length > 1 ? 's' : '') +
			'; labels must keep clear of one another and of marks:\n' +
			shown +
			more
		);
	}

	window.prep = function () {
		if (!BUILT) {
			init();
			build();
			BUILT = true;
		}
		prepare();
		return true;
	};

	// The build: every element the chart is drawn with. It runs the moment the
	// plan and the safe area have both arrived, which the runner does before it
	// loads the fonts, and only measures nothing: the real font is not in yet,
	// so prep, after the fonts, does the measuring and the seating. Why build
	// so early: the old page carried its chart from page load, before the fonts
	// were ready, and the composites a page makes before its fonts arrive are
	// part of what its later frames raster against. The port's proof is byte
	// equality with the old captures, and this was the last difference the
	// comparison could see (the grain's screen blend samples the page's paint
	// history), so the port keeps the old page's paint history: the chart is on
	// the page from the first moment its plan is.
	let BUILT = false;
	function build() {
		if (BUILT) {
			// A rebuild starts clean: the runner does not do this, but a page
			// that re-assigns the frame would want it.
			const old = document.getElementById('map-scene-style');
			if (old) old.remove();
			document.getElementById('stage').innerHTML = '';
			TRACKS.length = 0;
			STATICS.length = 0;
			STATIC_LABELS.length = 0;
			STATIC_MARKS.length = 0;
			ASKS.length = 0;
			TARGET = null;
			SWEEP_EL = null;
			for (const k in SITES_BY_ID) delete SITES_BY_ID[k];
			for (const k in labelWidths) delete labelWidths[k];
		}
		// The scene's own stylesheet, map.mjs's page CSS with the furniture's
		// classes renamed; the shared library's rules never reach these names.
		// Under the safe area the graticule's labels take the map label's ink
		// halo: the window's edge runs close under the panel's top, and the
		// land's outlines tangle with the type there.
		const geoHalo = SA
			? 'paint-order: stroke fill; stroke: ' +
				F.INK +
				'; stroke-width: 3.5px; stroke-opacity: 0.75;'
			: '';
		const css = `
#stage > svg.layer { position: absolute; left: 0; top: 0; display: block; }
.land { fill: ${F.PAPER}; fill-opacity: 0.03; stroke: none; }
.coast { fill: none; stroke: ${F.PAPER}; stroke-opacity: 0.45; stroke-width: 2; }
.graticule { fill: none; stroke: ${F.PAPER}; stroke-opacity: 0.13; stroke-width: 1; }
.geo-label {
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; fill: ${F.MUTED};
  ${geoHalo}
}
.area-fill { fill: url(#hatch); }
.area-frame { fill: none; stroke: ${F.PAPER}; stroke-opacity: 0.35; stroke-width: 2; }
.lane { stroke: ${F.PAPER}; stroke-opacity: 0.12; stroke-width: 2; }
.sea-lane {
  fill: none; stroke: ${F.MUTED}; stroke-opacity: 0.5; stroke-width: 2;
  stroke-dasharray: 1 9; stroke-linecap: round;
}
.range-ring { fill: none; stroke: ${F.PAPER}; stroke-opacity: 0.18; stroke-width: 1.5; }
.map-label {
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; fill: ${F.PAPER};
  paint-order: stroke fill; stroke: ${F.INK}; stroke-width: 3.5px; stroke-opacity: 0.75;
}
.eff-label, .tgt-label { fill: ${F.LIME}; }
.sea-lane-label { fill: ${F.MUTED}; }
.range-ring-label { fill: ${F.MUTED}; font-size: 24px; }
.range-readout {
  font-family: '${F.FONT}'; font-size: 24px; font-weight: 500;
  letter-spacing: 0.12em; fill: ${F.LIME};
  paint-order: stroke fill; stroke: ${F.INK}; stroke-width: 3px; stroke-opacity: 0.75;
}
.sweep {
  position: absolute; border-radius: 50%; will-change: transform;
  background:
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 359.4deg, color-mix(in oklab, ${F.LIME} 88%, transparent) 360deg),
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 318deg, color-mix(in oklab, ${F.LIME} 14%, transparent) 344deg, color-mix(in oklab, ${F.LIME} 58%, transparent) 360deg),
    conic-gradient(from 0deg at 50% 50%, transparent 0deg 280deg, color-mix(in oklab, ${F.LIME} 26%, transparent) 360deg);
  mask-image: radial-gradient(closest-side, #000 26%, transparent 90%);
  -webkit-mask-image: radial-gradient(closest-side, #000 26%, transparent 90%);
}
.grain { position: absolute; left: 0; top: 0; opacity: 0.05; mix-blend-mode: screen; }
.rule-top { position: absolute; left: ${PAD}px; right: ${PAD}px; height: 1px; background: ${F.LINE}; }
.m-caption {
  position: absolute; left: ${PAD}px;
  font-family: '${F.FONT}'; font-size: 28px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; color: ${F.PAPER};
}
.m-caption::before { content: '['; color: rgba(255, 255, 255, 0.5); margin-right: 0.4em; }
.m-caption::after  { content: ']'; color: rgba(255, 255, 255, 0.5); margin-left: 0.4em; }
.m-chain {
  position: absolute; left: 50%; translate: -50% 0;
  display: flex; align-items: center; gap: 14px;
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap;
  opacity: 0;
  text-shadow: 0 0 4px ${F.INK}, 0 0 10px ${F.INK};
}
.m-step { color: ${F.MUTED}; }
.m-step.cur { color: ${F.LIME}; }
.m-step.past { color: ${F.PAPER}; }
.m-sep { display: block; }
.m-readout {
  position: absolute; left: ${PAD}px; right: ${PAD}px; height: ${FOOT_H}px;
  display: flex; align-items: center; justify-content: space-between;
  border-top: 1px solid ${F.LINE};
  font-family: '${F.FONT}'; font-size: 24px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; color: ${F.MUTED};
}
.m-readout b { color: ${F.PAPER}; font-weight: 500; }
.ask {
  position: absolute; background: ${F.INK}; border: 1px solid ${F.LINE};
  padding: 8px 12px; font-family: '${F.FONT}'; font-size: 24px; font-weight: 500;
  letter-spacing: 0.1em; color: ${F.MUTED}; white-space: nowrap; opacity: 0;
}
.ask .keys { color: ${F.PAPER}; }
.ask .ans { color: ${F.LIME}; }
.ask .res { color: ${F.LIME}; margin-top: 3px; opacity: 0; }
`;
		document.head.insertAdjacentHTML(
			'beforeend',
			'<style id="map-scene-style">' + css + '</style>'
		);
		const stage = document.getElementById('stage');
		// The old page's body.opaque: the ink ground is the body's own
		// background, not the stage's, because the grain screen-blends against
		// the backdrop and the compositor's flattening of that backdrop is part
		// of what a frame is. Keeping the ground where the old page kept it
		// keeps the blend's raster the old page's raster.
		document.body.style.background = F.INK;

		// The stage's children, in the order the old page had them: the base
		// layer, the sweep's clipped wrapper, the marks layer, the ask panels,
		// the caption, the header rule, the chain header, the grain, the
		// readout. The grain screens over everything below it and under the
		// readout, as it did.
		const defs =
			'<defs><clipPath id="mapclip"><rect x="' +
			BOX.left +
			'" y="' +
			BOX.top +
			'" width="' +
			BOX.width +
			'" height="' +
			BOX.height +
			'"/></clipPath>' +
			(SA
				? '<clipPath id="mapclip2"><rect x="' +
					WIN_CLIP[0] +
					'" y="' +
					WIN_CLIP[1] +
					'" width="' +
					(WIN_CLIP[2] - WIN_CLIP[0]) +
					'" height="' +
					(WIN_CLIP[3] - WIN_CLIP[1]) +
					'"/></clipPath>'
				: '') +
			'<pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
			'<line x1="0" y1="0" x2="0" y2="16" stroke="' +
			F.PAPER +
			'" stroke-opacity="0.16" stroke-width="1"/></pattern></defs>';
		const base = document.createElementNS(NS, 'svg');
		base.setAttribute('class', 'layer');
		base.setAttribute('id', 'base');
		base.setAttribute('width', W);
		base.setAttribute('height', H);
		base.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
		base.innerHTML = defs + '<g clip-path="url(#mapclip)">' + baseMarkup(coastRings()) + '</g>';
		stage.appendChild(base);

		// The lanes' names and the ring's figure live in the base layer's own
		// group, above its lines, and take their seats in prepare.
		const baseGroup = base.querySelector('g[clip-path]');
		S.lanes.forEach((lane, i) => {
			const el = svgEl(
				'text',
				{
					class: 'map-label sea-lane-label',
					'dominant-baseline': 'central',
					id: 'lane-label-' + i,
					x: -1000,
					y: -1000
				},
				baseGroup
			);
			el.textContent = lane.label;
		});
		if (S.range) {
			const el = svgEl(
				'text',
				{
					class: 'map-label range-ring-label',
					'dominant-baseline': 'central',
					id: 'range-label',
					x: -1000,
					y: -1000
				},
				baseGroup
			);
			el.textContent = S.range.km + ' KM';
		}

		if (S.sweep) {
			const wrap = document.createElement('div');
			wrap.style.cssText =
				'position:absolute;left:' +
				BOX.left +
				'px;top:' +
				BOX.top +
				'px;width:' +
				BOX.width +
				'px;height:' +
				BOX.height +
				'px;overflow:hidden';
			wrap.innerHTML = '<div class="sweep" id="sweep"></div>';
			stage.appendChild(wrap);
		}

		const marksSvg = document.createElementNS(NS, 'svg');
		marksSvg.setAttribute('class', 'layer');
		marksSvg.setAttribute('id', 'marks');
		marksSvg.setAttribute('width', W);
		marksSvg.setAttribute('height', H);
		marksSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
		marksSvg.innerHTML = '<g id="marks-root" clip-path="url(#mapclip)"></g>';
		stage.appendChild(marksSvg);

		const panels = document.createElement('div');
		panels.id = 'panels';
		stage.appendChild(panels);

		if (S.caption) {
			const cap = document.createElement('div');
			cap.className = 'm-caption';
			cap.textContent = S.caption;
			cap.style.top = 26 + F.frame.top + 'px';
			stage.appendChild(cap);
		}
		const rule = document.createElement('div');
		rule.className = 'rule-top';
		rule.style.top = HEADER_RULE_Y + F.frame.top + 'px';
		stage.appendChild(rule);
		const chain = chainEl();
		if (chain) stage.appendChild(chain);
		stage.insertAdjacentHTML('beforeend', GRAIN);
		const readout = readoutEl();
		if (readout) stage.appendChild(readout);

		// The marks layer's contents, in map.mjs's build order: the ships'
		// underlines, then the tracks, then the sites, the effectors and the
		// target; the sweep takes its place about its site last, from the same
		// table of sites.
		TRACKS_G = svgEl('g', { id: 'g-tracks' }, byId('marks-root'));
		buildLanes();
		const tracksSub = svgEl('g', { id: 'g-moving' }, TRACKS_G);
		const gKeep = TRACKS_G;
		TRACKS_G = tracksSub;
		S.tracks.forEach((tr, i) => buildTrack(tr, i));
		TRACKS_G = gKeep;
		for (const site of S.sites) siteMark(site);
		for (const ef of S.effectors) buildEffector(ef);
		if (S.target) {
			let ti = -1;
			for (let k = 0; k < S.tracks.length; k++) if (S.tracks[k].id === S.target.track) ti = k;
			buildTarget(S.target, ti);
		}
		if (S.sweep) {
			SWEEP_EL = byId('sweep');
			const siteAt = SITES_BY_ID[S.sweep.site].at;
			const r = S.sweep.radius;
			SWEEP_EL.style.left = siteAt[0] - r + 'px';
			SWEEP_EL.style.top = siteAt[1] - r + 'px';
			SWEEP_EL.style.width = 2 * r + 'px';
			SWEEP_EL.style.height = 2 * r + 'px';
		}
	}

	// The traps that make the build run at plan arrival: see the comment on
	// build() above. Both properties keep plain reads working everywhere.
	function tryBuild() {
		if (!BUILT && S !== null && FRAME !== null) {
			init();
			build();
			BUILT = true;
		}
	}
	Object.defineProperty(window.F, 'plan', {
		configurable: true,
		get() {
			return S;
		},
		set(v) {
			S = v;
			tryBuild();
		}
	});
	Object.defineProperty(window.F, 'frame', {
		configurable: true,
		get() {
			return FRAME;
		},
		set(v) {
			FRAME = v;
			if (BUILT) {
				// The safe area moved under a built chart: rebuild from it.
				BUILT = false;
				init();
				build();
				BUILT = true;
			} else {
				tryBuild();
			}
		}
	});

	window.render = render;
})();
