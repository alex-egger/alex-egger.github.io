// The osd scene's page, moved from osd.mjs's pageHTML: the frame corner
// brackets, the centre reticle, the telemetry blocks, the caption and the track
// that osd.mjs built, and its render(t), which is a pure function of time. What
// the shared library has, the page takes (F.haloText, F.corner, F.div, F.clamp,
// F.lerp, F.pad2); the pixels are the old tool's. What the library lacks (the
// reticle, the telemetry blocks, the track box with its own tighter arms) is
// kept here as osd.mjs drew it. The plan arrives on F.plan before prep runs;
// prep builds the DOM once and reads the safe area while it places things.
'use strict';

(function () {
	const F = window.F;
	// osd.mjs's own geometry, in 1080 design units, scaled by the page's real
	// height in prep. Its corner brackets sit 40 px in from the frame edges with
	// 48 px arms at 3 px; its type is 26 px.
	const CORNER_INSET = 40;
	const CORNER_ARM = 48;
	const STROKE = 3;
	const RET_ARM = 56;
	const RET_GAP = 18;
	const TEXT_SIZE = 26;
	const TEXT_X = 56;
	const TEXT_Y = 52;
	const LOCK = 0.25; // seconds the track's lock-on takes

	let GEO = null;
	let FROM = 0;
	let TO = 0;
	let FPS = 24;
	let TC0 = null;
	let stat = null;
	let tl = null;
	let tr = null;
	let bl = null;
	let tc = null;
	let trackGroup = null;
	let trackSpec = null;
	let tb = [];
	let tlabel = null;

	// The track's brackets, as osd.mjs draws them: four divs with two bordered
	// sides each, arms clamped between 16 and 36 on the design grid, a tighter
	// pair than the shared F.brackets keeps (overlay.mjs's 22 to 48), so the old
	// code is kept here rather than bent through the library.
	function setTrack(x, y, w, h) {
		const arm = F.clamp(0.12 * Math.min(w, h), 16 * (GEO.h / 1080), 36 * (GEO.h / 1080));
		const pos = [
			[x, y],
			[x + w - arm, y],
			[x, y + h - arm],
			[x + w - arm, y + h - arm]
		];
		const sides = [
			['top', 'left'],
			['top', 'right'],
			['bottom', 'left'],
			['bottom', 'right']
		];
		for (let k = 0; k < 4; k++) {
			const b = tb[k];
			b.style.borderStyle = 'solid';
			b.style.left = pos[k][0] + 'px';
			b.style.top = pos[k][1] + 'px';
			b.style.width = arm + 'px';
			b.style.height = arm + 'px';
			b.style.borderTopWidth = (sides[k][0] === 'top' ? GEO.sw : 0) + 'px';
			b.style.borderRightWidth = (sides[k][1] === 'right' ? GEO.sw : 0) + 'px';
			b.style.borderBottomWidth = (sides[k][0] === 'bottom' ? GEO.sw : 0) + 'px';
			b.style.borderLeftWidth = (sides[k][1] === 'left' ? GEO.sw : 0) + 'px';
		}
	}

	window.prep = function () {
		const plan = F.plan;
		const W = F.W;
		const H = F.H;
		const S = H / 1080;
		FROM = plan.from;
		TO = plan.to;
		FPS = plan.fps;
		const g = (v) => v * S;
		GEO = {
			w: W,
			h: H,
			inset: g(CORNER_INSET),
			arm: g(CORNER_ARM),
			sw: g(STROKE),
			retArm: g(RET_ARM),
			retGap: g(RET_GAP),
			tx: g(TEXT_X),
			ty: g(TEXT_Y),
			fs: g(TEXT_SIZE)
		};
		// The scene's own classes, osd.mjs's .grp, .mark, .brk-l, .brk-r and
		// .tlabel. The text classes come with the library: .txt was moved there as
		// .F-txt, .txt-dim as .F-txt-dim.
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.grp { position: absolute; inset: 0; }
.mark { position: absolute; box-sizing: border-box; }
.brk-l { margin-right: 0.4em; }
.brk-r { margin-left: 0.4em; }
.tlabel {
  position: absolute;
  font-family: '${F.FONT}', monospace; font-weight: 500;
  font-size: ${GEO.fs}px;
  line-height: 1.25;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: pre;
  color: ${F.LIME};
  text-shadow: ${F.HALO};
}
</style>`
		);

		// The static group fades as one at the end of the display (osd.mjs's #static).
		stat = F.div('grp', F.stage);
		stat.id = 'static';
		stat.style.opacity = '0';
		const i = GEO.inset;
		const arm = GEO.arm;
		if (plan.corners) {
			// The brackets sit on the frame's edges, so they move with them: the top
			// pair down by the safe area's top, the bottom pair up by its bottom.
			const sides = [
				[i, i + F.frame.top, 'top', 'left'],
				[W - i - arm, i + F.frame.top, 'top', 'right'],
				[i, H - i - arm - F.frame.bottom, 'bottom', 'left'],
				[W - i - arm, H - i - arm - F.frame.bottom, 'bottom', 'right']
			];
			for (const s of sides) {
				const b = F.div('mark', stat);
				b.style.borderColor = F.PAPER;
				F.corner(b, s[0], s[1], arm, arm, s[2], s[3], GEO.sw);
				b.style.opacity = '0.55';
			}
		}
		if (plan.reticle) {
			// The reticle stays at the centre of the real frame: a drone's aim point
			// is on the world, not on the site's chrome.
			const sw = GEO.sw;
			const cx = Math.round(W / 2);
			const cy = Math.round(H / 2);
			const gap = GEO.retGap;
			const ra = GEO.retArm;
			const arms = [
				[cx - gap - ra, cy - 1, ra, sw],
				[cx + gap, cy - 1, ra, sw],
				[cx - 1, cy - gap - ra, sw, ra],
				[cx - 1, cy + gap, sw, ra]
			];
			for (const a of arms) {
				const m = F.div('mark', stat);
				m.style.background = F.PAPER;
				m.style.left = a[0] + 'px';
				m.style.top = a[1] + 'px';
				m.style.width = a[2] + 'px';
				m.style.height = a[3] + 'px';
				m.style.opacity = '0.7';
			}
		}
		const T = plan.telemetry;
		if (T && (T.alt !== null || T.gs !== null)) {
			tl = F.haloText(stat, GEO.fs);
			tl.style.left = GEO.tx + 'px';
			tl.style.top = GEO.ty + F.frame.top + 'px';
		}
		if (T && (T.hdg !== null || T.gimbal !== null)) {
			tr = F.haloText(stat, GEO.fs);
			tr.style.right = GEO.tx + 'px';
			tr.style.top = GEO.ty + F.frame.top + 'px';
			tr.style.marginRight = '-0.1em'; // the trailing letter-space sits outside the frame edge
			tr.style.textAlign = 'right';
		}
		/*
		 * The two blocks at the foot do not move up with the brackets. Raised by the bottom band
		 * they stood on the page's facts line, which runs across the frame at that height while the
		 * title card is up; at the frame's own foot they are below the page's links, the one place
		 * there that is free, under the page's shade and quiet. The timecode steps left of the
		 * page's round control in that corner. At 0,0 both are where osd.mjs put them.
		 */
		const FOOT_ROOM = 120;
		if (T && (T.lat !== null || T.lon !== null)) {
			bl = F.haloText(stat, GEO.fs);
			bl.style.left = GEO.tx + 'px';
			bl.style.bottom = GEO.ty + 'px';
		}
		if (T && T.timecode !== null) {
			tc = F.haloText(stat, GEO.fs);
			tc.style.right = GEO.tx + (F.frame.bottom > 0 ? FOOT_ROOM : 0) + 'px';
			tc.style.bottom = GEO.ty + 'px';
			tc.style.marginRight = '-0.1em';
			tc.style.textAlign = 'right';
			const p = T.timecode.split(':');
			TC0 = { h: Number(p[0]), m: Number(p[1]), s: Number(p[2]), f: Number(p[3]) };
		}
		if (plan.caption) {
			const cap = F.haloText(stat, GEO.fs);
			cap.style.left = '50%';
			cap.style.top = GEO.ty + F.frame.top + 'px';
			cap.style.translate = '-50% 0';
			if (plan.caption.bracketed) {
				const ob = document.createElement('span');
				ob.className = 'F-txt-dim brk-l';
				ob.textContent = '[';
				cap.appendChild(ob);
				const mid = document.createElement('span');
				mid.textContent = plan.caption.inner;
				cap.appendChild(mid);
				const cb = document.createElement('span');
				cb.className = 'F-txt-dim brk-r';
				cb.textContent = ']';
				cap.appendChild(cb);
			} else {
				cap.textContent = plan.caption.inner;
			}
		}
		if (plan.track) {
			// px geometry, as osd.mjs's pageHTML computed it before the page ran. The
			// track stays where the shot's fractions put it: the box is on a vehicle
			// in the world, and neither it nor its label moves for a safe area.
			trackSpec = {
				from: plan.track.from,
				to: plan.track.to,
				bx: plan.track.box[0] * W,
				by: plan.track.box[1] * H,
				bw: plan.track.box[2] * W,
				bh: plan.track.box[3] * H,
				label: plan.track.label,
				range: plan.track.range
			};
			trackGroup = F.div('grp', F.stage);
			trackGroup.id = 'track';
			trackGroup.style.opacity = '0';
			tb = [];
			for (let k = 0; k < 4; k++) {
				const m = F.div('mark', trackGroup);
				m.style.borderColor = F.LIME;
				tb.push(m);
			}
			tlabel = F.div('tlabel', trackGroup);
			tlabel.style.left = trackSpec.bx + 'px';
			tlabel.textContent = trackSpec.label; // so prep can measure its height
		}

		// The label's height must be measured with the real font; the fonts are
		// loaded before prep is called. osd.mjs's own prep, kept as it was.
		if (tlabel) {
			const h = tlabel.offsetHeight;
			tlabel.style.top = Math.max(trackSpec.by - 10 * (H / 1080) - h, 12 * (H / 1080)) + 'px';
		}
		return true;
	};

	// osd.mjs's render(t), with its clamp, lerp and pad2 now the shared F.clamp,
	// F.lerp and F.pad2 (the three helpers osd.mjs kept together, moved to the
	// library unchanged). The fade is its own: the display fades over its last
	// 0.15 s and is gone at `to`, not after it.
	window.render = function (t) {
		const fade = F.clamp((TO - t) / 0.15, 0, 1);
		const u = F.clamp((t - FROM) / (TO - FROM), 0, 1);
		stat.style.opacity = (t >= FROM - 1e-9 ? fade : 0).toFixed(4);
		const T = F.plan.telemetry;
		if (tl) {
			const p1 = [];
			if (T.alt !== null) p1.push('ALT ' + Math.round(F.lerp(T.alt[0], T.alt[1], u)) + ' M');
			if (T.gs !== null) p1.push('GS ' + Math.round(F.lerp(T.gs[0], T.gs[1], u)) + ' KM/H');
			tl.textContent = p1.join(' \u00b7 ');
		}
		if (tr) {
			const p2 = [];
			if (T.hdg !== null) p2.push('HDG ' + Math.round(F.lerp(T.hdg[0], T.hdg[1], u)) + '\u00b0');
			if (T.gimbal !== null) {
				p2.push('GIMBAL ' + Math.round(F.lerp(T.gimbal[0], T.gimbal[1], u)) + '\u00b0');
			}
			tr.textContent = p2.join(' \u00b7 ');
		}
		if (bl) {
			const p3 = [];
			if (T.lat !== null) {
				const la = F.lerp(T.lat[0], T.lat[1], u);
				p3.push(Math.abs(la).toFixed(3) + '\u00b0' + (la < 0 ? 'S' : 'N'));
			}
			if (T.lon !== null) {
				const lo = F.lerp(T.lon[0], T.lon[1], u);
				p3.push(Math.abs(lo).toFixed(3) + '\u00b0' + (lo < 0 ? 'W' : 'E'));
			}
			bl.textContent = p3.join(' ');
		}
		if (tc) {
			const totF = TC0.f + Math.round(t * FPS);
			const ss = TC0.s + Math.floor(totF / FPS);
			const mm = TC0.m + Math.floor(ss / 60);
			tc.textContent =
				F.pad2(TC0.h + Math.floor(mm / 60)) +
				':' +
				F.pad2(mm % 60) +
				':' +
				F.pad2(ss % 60) +
				':' +
				F.pad2(totF % FPS);
		}
		if (trackGroup) {
			if (t < trackSpec.from - 1e-9 || t >= trackSpec.to - 1e-9) {
				trackGroup.style.opacity = '0.0000';
			} else {
				// Lock-on: from a 1.5x rectangle centred on the box, easing out onto
				// the box; opacity rides from 0.55 to 1. osd.mjs's own numbers.
				const p = F.clamp((t - trackSpec.from) / LOCK, 0, 1);
				const e = 1 - Math.pow(1 - p, 3);
				trackGroup.style.opacity = ((0.55 + 0.45 * e) * fade).toFixed(4);
				const iw = trackSpec.bw * 1.5;
				const ih = trackSpec.bh * 1.5;
				const x = trackSpec.bx + ((trackSpec.bw - iw) / 2) * (1 - e);
				const y = trackSpec.by + ((trackSpec.bh - ih) / 2) * (1 - e);
				setTrack(x, y, iw + (trackSpec.bw - iw) * e, ih + (trackSpec.bh - ih) * e);
				const ru = F.clamp((t - trackSpec.from) / (trackSpec.to - trackSpec.from), 0, 1);
				tlabel.textContent =
					trackSpec.label +
					' \u00b7 ' +
					F.lerp(trackSpec.range[0], trackSpec.range[1], ru).toFixed(1) +
					' KM';
			}
		}
	};
})();
