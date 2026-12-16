// The page-side primitives every scene draws with, on one global, window.F.
// This file is plain script: the runner inlines it as text into the page, before
// the scene's own code, inside one classic <script>. Each helper below is a move
// of code that already exists in one of the old tools under
// /home/seneca/Videos/site-film/tools/, and the comment on it says which one.
// Where the old tools drew the same thing differently, the tool named in the
// comment is the one whose pixels are kept here; a scene that needs another
// tool's way of drawing it brings that way along in its own scene.page.js.
//
// What a scene gets: the palette and the halo, small DOM helpers, text with the
// site's dark halo, corner brackets, the typed ask, the chain header, the
// caption in square brackets, the foot readout, the grain, and the small number
// helpers. The runner sets F.plan (the scene's parsed plan) and F.frame (the
// safe area) before it calls window.prep(); a scene builds its DOM in prep and
// moves only styles in render(t), so every frame stays a pure function of time.
'use strict';

(function () {
	const F = {};

	// The palette, as the tools keep it: ink, paper, lime for state only, the
	// muted grey, and the hairline. INK, PAPER and LIME are the same three
	// constants osd.mjs, rts.mjs, map.mjs and picture.mjs keep; MUTED and LINE
	// are rts.mjs's and map.mjs's values.
	F.INK = '#050506';
	F.PAPER = '#ffffff';
	F.LIME = '#dff140';
	F.MUTED = '#8b9099';
	F.LINE = '#26292e';
	// The mono face the site serves, as rts.mjs, map.mjs, picture.mjs and osd.mjs
	// name it. The runner declares it from the same woff2 file the old tools embed.
	F.FONT = 'Geist Mono Variable';
	// The site's dial text-shadow, from osd.mjs: the dark halo that keeps white
	// type readable over a photograph.
	F.HALO = '0 0 4px #050506, 0 0 10px #050506';
	// The SVG namespace rts.mjs builds its marks in.
	F.NS = 'http://www.w3.org/2000/svg';

	// The frame the page draws on, from the runner's stage element.
	const stage = document.getElementById('stage');
	F.stage = stage;
	F.W = stage.clientWidth;
	F.H = stage.clientHeight;

	// The safe area: how much of the top and the bottom of the frame the page's
	// own chrome covers when a reel plays behind it. The runner sets this before
	// prep; 0 and 0 (here and by default) draw exactly what the old tools drew.
	// Only the three shared pieces of furniture read it: the caption and the
	// chain header move down by F.frame.top, the foot readout moves up from the
	// foot by F.frame.bottom. Nothing else in a scene moves.
	F.frame = { top: 0, bottom: 0 };

	// The small number helpers, moved from osd.mjs, which keeps all three together.
	F.clamp = function clamp(v, lo, hi) {
		return Math.min(Math.max(v, lo), hi);
	};
	F.lerp = function lerp(a, b, u) {
		return a + (b - a) * u;
	};
	F.pad2 = function pad2(n) {
		return String(n).padStart(2, '0');
	};

	// Element creation, moved from osd.mjs (a div with a class, appended) and
	// rts.mjs (an SVG element with attributes, appended).
	F.div = function div(cls, parent) {
		const d = document.createElement('div');
		d.className = cls;
		parent.appendChild(d);
		return d;
	};
	F.svgEl = function svgEl(tag, attrs, parent) {
		const node = document.createElementNS(F.NS, tag);
		for (const k in attrs) node.setAttribute(k, attrs[k]);
		parent.appendChild(node);
		return node;
	};

	// HTML escaping for words a cue file carries, as picture.mjs's esc() does it.
	F.esc = function esc(text) {
		return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	};

	// Text with the site's dark halo, moved from osd.mjs's .txt: the site's mono
	// face at weight 500, upper case, a tenth of an em of tracking, white on the
	// halo. The size is set by the caller, as osd.mjs set it per tool.
	F.haloText = function haloText(parent, size, text) {
		const el = F.div('F-txt', parent);
		el.style.fontSize = size + 'px';
		if (text !== undefined) el.textContent = text;
		return el;
	};

	// One border corner, moved from osd.mjs's corner(): x, y, w, h plus the two
	// bordered sides. osd.mjs read the stroke from its own GEO.sw; here it is the
	// sw argument.
	F.corner = function corner(el, x, y, w, h, a, b, sw) {
		el.style.left = x + 'px';
		el.style.top = y + 'px';
		el.style.width = w + 'px';
		el.style.height = h + 'px';
		el.style.borderStyle = 'solid';
		el.style.borderTopWidth = (a === 'top' || b === 'top' ? sw : 0) + 'px';
		el.style.borderRightWidth = (a === 'right' || b === 'right' ? sw : 0) + 'px';
		el.style.borderBottomWidth = (a === 'bottom' || b === 'bottom' ? sw : 0) + 'px';
		el.style.borderLeftWidth = (a === 'left' || b === 'left' ? sw : 0) + 'px';
	};

	// The four corner brackets of a lock-on frame, moved from overlay.mjs: four
	// divs with two bordered sides each, and a set(x, y, w, h) whose arms clamp
	// to the box (a twelfth of the shorter side, between 22 and 48 on the 1080
	// design grid, scaled by s). overlay.mjs read its stroke and scale from the
	// page it built; here they are the sw and s arguments.
	F.brackets = function brackets(parent, sw, s) {
		const sides = [
			['top', 'left'],
			['top', 'right'],
			['bottom', 'left'],
			['bottom', 'right']
		];
		const els = sides.map(() => {
			const b = document.createElement('div');
			b.className = 'br';
			b.style.borderWidth = '0';
			b.style.borderStyle = 'solid';
			b.style.borderColor = F.LIME;
			parent.appendChild(b);
			return b;
		});
		const cap = (side) => 'border' + side[0].toUpperCase() + side.slice(1) + 'Width';
		els.forEach((b, k) => {
			b.style[cap(sides[k][0])] = sw + 'px';
			b.style[cap(sides[k][1])] = sw + 'px';
		});
		return {
			els,
			set(x, y, w, h) {
				const arm = F.clamp(0.12 * Math.min(w, h), 22 * s, 48 * s);
				const pos = [
					[x, y],
					[x + w - arm, y],
					[x, y + h - arm],
					[x + w - arm, y + h - arm]
				];
				els.forEach((b, k) => {
					b.style.left = pos[k][0] + 'px';
					b.style.top = pos[k][1] + 'px';
					b.style.width = arm + 'px';
					b.style.height = arm + 'px';
				});
			}
		};
	};

	// The typed ask, moved from overlay.mjs: a panel that arrives, waits 0.7 s,
	// types `run? [y/N] <answer>` at 28 characters a second with a blinking block
	// cursor, then brings the result line up in lime. The sizes are on the 1080
	// design grid, scaled by s, as overlay.mjs scaled them. update(t, lockT) is
	// overlay.mjs's updateAsk: the ask waits for the lock if its own time lands
	// inside the lock-on.
	F.TYPE_SPEED = 28;
	F.ask = function ask(parent, spec, s) {
		const panel = F.div('panel', parent);
		panel.style.padding = 10 * s + 'px';
		panel.style.borderRadius = 4 * s + 'px';
		panel.style.fontSize = 30 * s + 'px';
		panel.style.display = 'none';
		const line = F.div('pline', panel);
		const text = document.createElement('span');
		const cursor = document.createElement('span');
		cursor.className = 'cursor';
		cursor.style.visibility = 'hidden';
		line.appendChild(text);
		line.appendChild(cursor);
		const result = F.div('rline', panel);
		result.style.marginTop = 8 * s + 'px';
		result.style.opacity = '0';
		result.textContent = spec.result;
		return {
			panel,
			text,
			cursor,
			result,
			update(t, lockT) {
				const at = Math.max(spec.at, lockT);
				if (t < at) {
					panel.style.display = 'none';
					return;
				}
				panel.style.display = '';
				const typeT = at + 0.7;
				const n = F.clamp(Math.floor((t - typeT) * F.TYPE_SPEED), 0, spec.answer.length);
				text.textContent = 'run? [y/N] ' + spec.answer.slice(0, n);
				const done = typeT + spec.answer.length / F.TYPE_SPEED;
				const on = t >= typeT && (t < done || Math.floor((t - done) / 0.5) % 2 === 0);
				cursor.style.visibility = on ? 'visible' : 'hidden';
				result.style.opacity = String(F.clamp((t - done - 0.5) / 0.15, 0, 1));
			}
		};
	};

	// The chain header, moved from picture.mjs: the steps parted by small lime
	// chevrons, centred over the frame on the caption's own line, muted until its
	// time, lime while it is the current step, white once the next has taken
	// over. rts.mjs and map.mjs draw theirs "as picture.mjs draws it", so this is
	// the canonical one. It sits at picture.mjs's 36 px from the top, moved down
	// by the safe area.
	F.chain = function chain(parent, steps) {
		const CHEVRON =
			'<svg class="chain-sep" width="13" height="18" viewBox="0 0 9 12"><path d="M1.5 1.5 L7.5 6 L1.5 10.5" fill="none" stroke="#dff140" stroke-width="1.2"/></svg>';
		const el = document.createElement('div');
		el.className = 'chain';
		el.id = 'chain';
		const parts = [];
		steps.forEach((step, i) => {
			if (i > 0) parts.push(CHEVRON);
			parts.push('<span class="chain-step">' + F.esc(step) + '</span>');
		});
		el.innerHTML = parts.join('');
		el.style.top = 36 + F.frame.top + 'px';
		parent.appendChild(el);
		const spans = el.querySelectorAll('.chain-step');
		return {
			el,
			update(t, at) {
				el.style.opacity = F.clamp((t - at[0]) / 0.15, 0, 1).toFixed(3);
				for (let chi = 0; chi < spans.length; chi++) {
					let cls = 'chain-step';
					if (t >= at[chi]) {
						cls += chi === spans.length - 1 || t < at[chi + 1] ? ' cur' : ' past';
					}
					if (spans[chi].className !== cls) spans[chi].className = cls;
				}
			}
		};
	};

	// The caption in square brackets, moved from rts.mjs: the words at 28 px on
	// the site's margin (rts.mjs's PAD, 44 px), the brackets dimmer than the
	// words they hold, with the halo rts.mjs puts on its furniture over footage
	// so the caption reads on ink and on a photograph alike. It sits at rts.mjs's
	// 30 px from the top, moved down by the safe area.
	F.caption = function caption(parent, text) {
		const el = document.createElement('div');
		el.className = 'caption';
		el.textContent = text;
		el.style.top = 30 + F.frame.top + 'px';
		parent.appendChild(el);
		return el;
	};

	// The foot readout, moved from rts.mjs: the counts on the left, the task
	// figure that rises on the right, on a hairline above the foot. update(t,
	// seconds) is rts.mjs's rising figure. It stands on the foot, moved up by the
	// safe area.
	F.readout = function readout(parent, spec) {
		const el = document.createElement('div');
		el.className = 'readout';
		const left = document.createElement('span');
		left.innerHTML = spec.left
			.map((part) => F.esc(part[0]) + ' <b>' + part[1] + '</b>')
			.join(' \u00b7 ');
		const right = document.createElement('span');
		right.innerHTML = 'TASK <b>' + spec.task[0] + '%</b>';
		const fig = right.querySelector('b');
		el.appendChild(left);
		el.appendChild(right);
		el.style.bottom = F.frame.bottom + 'px';
		parent.appendChild(el);
		return {
			el,
			update(t, seconds) {
				const t0 = spec.task[0];
				const t1 = spec.task[1];
				fig.textContent = Math.round(t0 + (t1 - t0) * F.clamp(t / seconds, 0, 1)) + '%';
			}
		};
	};

	// The grain, moved from card.mjs: a 96 by 96 tile of noise with a fixed seed,
	// generated once onto a canvas so every run of a scene draws the same card.
	// (picture.mjs and map.mjs grain their full-frame pictures with an SVG
	// turbulence filter instead; a scene porting one of those brings that along.)
	F.grain = function grain(parent) {
		const el = F.div('F-grain', parent);
		el.style.position = 'absolute';
		el.style.inset = '0';
		const c = document.createElement('canvas');
		c.width = c.height = 96;
		const ctx = c.getContext('2d');
		const img = ctx.createImageData(96, 96);
		let seed = 0x1234abcd;
		const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
		for (let i = 0; i < img.data.length; i += 4) {
			const v = Math.floor(rnd() * 255);
			img.data[i] = v;
			img.data[i + 1] = v;
			img.data[i + 2] = v;
			img.data[i + 3] = Math.floor(rnd() * 15); // at most about 6% opacity
		}
		ctx.putImageData(img, 0, 0);
		el.style.background = 'url(' + c.toDataURL('image/png') + ')';
		return el;
	};

	// The primitives' own stylesheet, each rule moved from the tool named above
	// it. Nothing here reaches a scene's own classes, so a scene's stylesheet
	// and this one never argue.
	const css = `
.br { position: absolute; box-sizing: border-box; border: 0 solid ${F.LIME}; }
.panel {
  position: absolute; box-sizing: border-box;
  background: rgb(5 5 6 / 0.72); border-radius: 3px;
  font-family: '${F.FONT}', monospace; font-weight: 500; white-space: pre;
}
.pline { color: #ffffff; line-height: 1.35; }
.rline { color: ${F.LIME}; line-height: 1.35; }
.cursor { display: inline-block; width: 1ch; height: 1.15em; background: ${F.LIME}; vertical-align: -0.2em; }
.chain {
  position: absolute; left: 50%; translate: -50% 0;
  display: flex; align-items: center; gap: 18px;
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap;
  opacity: 0;
  text-shadow: 0 0 4px ${F.INK}, 0 0 10px ${F.INK};
}
.chain-step { color: ${F.MUTED}; }
.chain-step.cur { color: ${F.LIME}; }
.chain-step.past { color: ${F.PAPER}; }
.chain-sep { display: block; }
.caption {
  position: absolute; left: 44px;
  font-family: '${F.FONT}'; font-size: 28px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; color: ${F.PAPER};
  text-shadow: 0 0 4px ${F.INK}, 0 0 10px ${F.INK}, 0 0 18px ${F.INK};
}
.caption::before { content: '['; color: rgba(255, 255, 255, 0.5); margin-right: 0.4em; }
.caption::after  { content: ']'; color: rgba(255, 255, 255, 0.5); margin-left: 0.4em; }
.readout {
  position: absolute; left: 44px; right: 44px; height: 60px;
  display: flex; align-items: center; justify-content: space-between;
  border-top: 2px solid ${F.LINE};
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; color: ${F.MUTED};
}
.readout b { color: ${F.PAPER}; font-weight: 500; }
.F-txt {
  position: absolute;
  font-family: '${F.FONT}', monospace;
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: pre;
  color: ${F.PAPER};
  text-shadow: ${F.HALO};
}
.F-txt-dim { color: rgba(255, 255, 255, 0.5); }
.F-grain { pointer-events: none; }
`;
	document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');

	window.F = F;
})();
