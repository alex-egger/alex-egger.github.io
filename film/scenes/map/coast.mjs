// The coastline loader, moved from /home/seneca/Videos/site-film/tools/map/coast.mjs.
// It reads the Natural Earth 1:50m land polygons (public domain; the file is kept
// beside this scene under data/, because it is map data a scene needs, not footage,
// and nothing of it is a shot), throws out the rings that cannot touch the window,
// and clips the rest to the window with Sutherland-Hodgman so a fill stays correct
// at the frame edge. Rings keep the orientation the data gives them; nothing here
// reverses one, so a ring inside another ring (a lake, a lagoon) is still a ring
// inside another ring when the page fills the land with even-odd rule, and the
// hole reads as a hole.
//
// What this file no longer does: project, simplify and round. The projection
// depends on the safe area, which only the page knows, so the rings travel as
// longitude and latitude and the page finishes the job with the same code
// map.mjs ran, in the same order. That is what makes a port byte-exact.
// If the land file is missing, a deterministic fictional coastline is drawn
// instead, as coast.mjs drew it, and the caller says so in a note.

import { existsSync, readFileSync } from 'node:fs';

// mulberry32, so the fictional fallback is the same coast every run.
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

function bboxIntersects(bbox, w) {
	return bbox[2] >= w.lon[0] && bbox[0] <= w.lon[1] && bbox[3] >= w.lat[0] && bbox[1] <= w.lat[1];
}

// Sutherland-Hodgman: clip one ring (array of [lon, lat]) against the window rectangle.
const EDGES = [
	{ axis: 0, at: 0, keepMin: true }, // west
	{ axis: 0, at: 1, keepMin: false }, // east
	{ axis: 1, at: 0, keepMin: true }, // south
	{ axis: 1, at: 1, keepMin: false } // north
];

function insideEdge(v, e, w) {
	const bound = w[e.axis === 0 ? 'lon' : 'lat'][e.at];
	return e.keepMin ? v[e.axis] >= bound : v[e.axis] <= bound;
}

function clipRing(ring, w) {
	let poly = ring;
	for (const e of EDGES) {
		if (poly.length === 0) break;
		const bound = w[e.axis === 0 ? 'lon' : 'lat'][e.at];
		const out = [];
		for (let i = 0; i < poly.length; i++) {
			const cur = poly[i];
			const prev = poly[(i + poly.length - 1) % poly.length];
			const curIn = insideEdge(cur, e, w);
			const prevIn = insideEdge(prev, e, w);
			if (curIn) {
				if (!prevIn) out.push(crossing(prev, cur, e, bound));
				out.push(cur);
			} else if (prevIn) {
				out.push(crossing(prev, cur, e, bound));
			}
		}
		poly = out;
	}
	return poly;
}

function crossing(a, b, e, bound) {
	const t = (bound - a[e.axis]) / (b[e.axis] - a[e.axis]);
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// A deterministic stand-in: a western island, a southern peninsula, a big
// eastern landmass, northern isles and an islet, drawn as wavy blobs. Not any
// real coast. The rings stay as longitude and latitude; the page projects them.
function fictionalCoast(w, rng) {
	const blobs = [
		{ c: [w.lon[0] - 0.4, 53.6], rx: 2.6, ry: 2.8, lobes: 7, phase: 1.1 },
		{ c: [w.lon[0] - 0.2, 49.6], rx: 3.2, ry: 1.4, lobes: 5, phase: 2.7 },
		{ c: [w.lon[1] + 1.6, 52.4], rx: 4.4, ry: 4.6, lobes: 9, phase: 0.4 },
		{ c: [w.lon[1] + 0.9, 56.2], rx: 2.2, ry: 1.1, lobes: 6, phase: 3.9 },
		{ c: [3.2, 55.4], rx: 0.7, ry: 0.5, lobes: 5, phase: 5.2 }
	];
	const rings = [];
	for (const b of blobs) {
		const phases = [rng() * 6.28, rng() * 6.28, rng() * 6.28];
		const ring = [];
		const N = 160;
		for (let i = 0; i < N; i++) {
			const a = (i / N) * Math.PI * 2;
			const swell =
				1 +
				0.22 * Math.sin(b.lobes * a + phases[0] + b.phase) +
				0.1 * Math.sin(2.7 * a + phases[1]) +
				0.05 * Math.sin(6.3 * a + phases[2]);
			ring.push([b.c[0] + b.rx * swell * Math.cos(a), b.c[1] + b.ry * swell * Math.sin(a)]);
		}
		rings.push(ring);
	}
	return rings;
}

// Entry point. Returns { source, tol, rings }: rings in longitude and latitude,
// clipped to the window (the fictional coast is not clipped, exactly as
// coast.mjs drew it unclipped and let the chart's own clip cut it), and tol is
// the Douglas-Peucker tolerance in frame px the page simplifies with.
export function loadCoast({ geojsonPath, window: w }) {
	if (!existsSync(geojsonPath)) {
		const rng = seeded(20261214);
		return { source: 'fictional', tol: 1.1, rings: fictionalCoast(w, rng) };
	}
	const fc = JSON.parse(readFileSync(geojsonPath, 'utf8'));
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
				// Cheap reject: ring bbox against the window.
				let x0 = Infinity,
					y0 = Infinity,
					x1 = -Infinity,
					y1 = -Infinity;
				for (const [lon, lat] of ring) {
					if (lon < x0) x0 = lon;
					if (lon > x1) x1 = lon;
					if (lat < y0) y0 = lat;
					if (lat > y1) y1 = lat;
				}
				if (!bboxIntersects([x0, y0, x1, y1], w)) continue;
				const clipped = clipRing(ring, w);
				if (clipped.length < 4) continue;
				rings.push(clipped);
			}
		}
	}
	return { source: 'natural-earth', tol: 0.5, rings };
}
