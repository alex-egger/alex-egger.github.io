// The overlay scene's page, moved from overlay/overlay.mjs's pageHTML: the cue
// elements overlay.mjs built, its measureAndPlace (label heights must be
// measured with the real font before anything is positioned), and its render(t),
// which is a pure function of time. The brackets are the shared F.brackets and
// the ask is the shared F.ask, both of them overlay.mjs's own code with the
// stroke and the scale passed in instead of read from the page's constants. The
// plan arrives on F.plan before prep runs.
//
// One thing overlay.mjs did not have: a box given as keyframes moves, and the
// label and the ask travel with it. A fixed box takes the old code and nothing
// else, so it draws exactly what overlay.mjs drew.
'use strict';

(function () {
	const F = window.F;
	// Sizes on the 1080 design grid, as overlay.mjs kept them. The frame is shown
	// about 1440 px wide on the page, and the first cut's 17 px names were too
	// small to read there, so nothing is set below 26 px.
	const LABEL_PX = 26;
	const STROKE_PX = 3;

	let CUES = [];

	window.prep = function () {
		const plan = F.plan;
		const W = F.W;
		const H = F.H;
		const S = H / 1080;
		// The scene's own classes. The .panel, .pline, .rline, .cursor and .br
		// rules the cues need come with the primitives, from overlay.mjs itself.
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.cue { position: absolute; inset: 0; }
.label { color: ${F.LIME}; text-transform: uppercase; letter-spacing: 0.12em; line-height: 1.05; }
</style>`
		);

		const stage = document.getElementById('stage');
		for (const cue of plan.cues) {
			// px geometry, as overlay.mjs's pageHTML computed it before the page ran,
			// so the page only does time.
			// A box given as keyframes [t, x, y, w, h] moves; the first one stands for
			// it until render, so the measuring below has numbers to place things by.
			const path = Array.isArray(cue.box[0]) ? cue.box : null;
			const first = path ? path[0].slice(1) : cue.box;
			const c = {
				from: cue.from,
				to: cue.to,
				labelText: cue.label,
				path,
				bx: first[0] * W,
				by: first[1] * H,
				bw: first[2] * W,
				bh: first[3] * H,
				// The ask flips above the box when the box sits in the lower third.
				above: first[1] * H + first[3] * H > (2 / 3) * H,
				ask: cue.ask,
				w: W,
				h: H,
				s: S
			};
			const el = document.createElement('div');
			el.className = 'cue';
			el.style.display = 'none';
			const sw = Math.max(STROKE_PX * S, 1);
			c.brackets = F.brackets(el, sw, S).set;
			// An empty label is a bracket with no name, for footage that names the thing itself.
			c.label = null;
			if (c.labelText) {
				c.label = document.createElement('div');
				c.label.className = 'panel label';
				c.label.style.padding = 9 * S + 'px';
				c.label.style.borderRadius = 4 * S + 'px';
				c.label.style.fontSize = LABEL_PX * S + 'px';
				c.label.style.opacity = '0';
				c.label.textContent = c.labelText;
				el.appendChild(c.label);
			}
			if (c.ask) {
				c.askEl = F.ask(el, c.ask, S);
			}
			stage.appendChild(el);
			c.el = el;
			CUES.push(c);
		}

		// Labels are absolutely placed, so their height must be measured with the
		// real font before anything is positioned. The cue group starts hidden, and
		// offsetHeight of a hidden subtree is zero, so unhide briefly to measure.
		// The fonts are loaded before prep is called, so this measures the real face.
		const gap = 12 * S;
		for (const c of CUES) {
			const wasHidden = c.el.style.display === 'none';
			c.el.style.display = '';
			c.labelH = c.label ? c.label.offsetHeight : 0;
			if (wasHidden) c.el.style.display = 'none';
			if (c.label) {
				c.label.style.left = c.bx + 'px';
				c.label.style.top = Math.max(c.by - gap - c.labelH, 8 * S) + 'px';
			}
			if (c.askEl) {
				c.askEl.panel.style.left = c.bx + 'px';
				if (c.above) c.askEl.panel.style.bottom = H - (c.by - gap - c.labelH - gap) + 'px';
				else c.askEl.panel.style.top = c.by + c.bh + gap + 'px';
			}
		}
		return true;
	};

	// Where a moving box is at time t: between two keyframes it has come the same
	// fraction of the way in x, y, w and h, as osd.mjs interpolates its telemetry.
	function boxAt(path, t) {
		let k = 0;
		while (k < path.length - 2 && t >= path[k + 1][0]) k++;
		const a = path[k];
		const b = path[k + 1];
		const u = F.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
		return [
			F.lerp(a[1], b[1], u),
			F.lerp(a[2], b[2], u),
			F.lerp(a[3], b[3], u),
			F.lerp(a[4], b[4], u)
		];
	}

	// The label over the box and the ask under it, placed as prep placed them.
	function place(c, W, H, gap) {
		if (c.label) {
			c.label.style.left = c.bx + 'px';
			c.label.style.top = Math.max(c.by - gap - c.labelH, 8 * c.s) + 'px';
		}
		if (c.askEl) {
			c.askEl.panel.style.left = c.bx + 'px';
			if (c.above) c.askEl.panel.style.bottom = H - (c.by - gap - c.labelH - gap) + 'px';
			else c.askEl.panel.style.top = c.by + c.bh + gap + 'px';
		}
	}

	// overlay.mjs's render(t): the lock-on eases out from a 1.5x rectangle onto
	// the box with opacity riding 0.55 to 1, the label fades in once locked, and
	// the ask waits for the lock.
	window.render = function (t) {
		for (const c of CUES) {
			const fade = F.clamp(1 - (t - c.to) / 0.15, 0, 1);
			if (fade <= 0 || t < c.from - 1e-9) {
				c.el.style.display = 'none';
				continue;
			}
			c.el.style.display = '';
			if (c.path) {
				const [px, py, pw, ph] = boxAt(c.path, t);
				c.bx = px * c.w;
				c.by = py * c.h;
				c.bw = pw * c.w;
				c.bh = ph * c.h;
				place(c, c.w, c.h, 12 * c.s);
			}
			const p = F.clamp((t - c.from) / 0.25, 0, 1);
			const e = 1 - Math.pow(1 - p, 3);
			c.el.style.opacity = String((0.55 + 0.45 * e) * fade);
			const iw = c.bw * 1.5;
			const ih = c.bh * 1.5;
			const x = c.bx + ((c.bw - iw) / 2) * (1 - e);
			const y = c.by + ((c.bh - ih) / 2) * (1 - e);
			c.brackets(x, y, iw + (c.bw - iw) * e, ih + (c.bh - ih) * e);
			const lockT = c.from + 0.25;
			if (c.label) c.label.style.opacity = String(F.clamp((t - lockT) / 0.12, 0, 1));
			if (c.askEl) c.askEl.update(t, lockT);
		}
	};
})();
