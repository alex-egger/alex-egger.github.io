// The card scene's page, moved from overlay/card.mjs's pageHTML: the DOM and the
// stylesheet card.mjs built, and its render(t), which is a pure function of time.
// Two things are named differently now and draw the same: the font family is the
// runner's 'Geist Mono Variable' (the same woff2 card.mjs embedded as 'Geist
// Mono'), and the stage is the runner's #stage instead of card.mjs's #frame. The
// plan arrives on F.plan before prep runs; prep builds the DOM once.
'use strict';

(function () {
	const F = window.F;
	// card.mjs's own colours; its muted grey is a shade different from the film
	// palette's, and the card keeps card.mjs's.
	const INK = '#050506';
	const LIME = '#dff140';
	const MUTED = '#8a8f98';
	const TYPE_SPEED = 28; // characters per second

	let LINES = [];

	window.prep = function () {
		const plan = F.plan;
		LINES = plan.lines;
		const stage = document.getElementById('stage');
		stage.style.background = INK;
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
#term {
  position: absolute; left: 14%; top: 30%;
  font-family: '${F.FONT}', monospace; font-weight: 500;
  font-size: ${plan.font}px; line-height: 1.6; white-space: pre;
}
.tline { display: none; }
.pre { color: ${LIME}; }
.text { color: #ffffff; }
.dim > .text { color: ${MUTED}; }
.lime > .text { color: ${LIME}; }
.cursor { display: inline-block; width: 1ch; height: 1.15em; background: ${LIME}; vertical-align: -0.2em; }
</style>`
		);

		// The grain first, so the text stands over it, as card.mjs laid it out.
		F.grain(stage);
		const term = document.createElement('div');
		term.id = 'term';
		stage.appendChild(term);

		for (const L of LINES) {
			const el = document.createElement('div');
			el.className = 'tline' + (L.dim ? ' dim' : '') + (L.lime ? ' lime' : '');
			if (L.prompt) {
				L.pre = document.createElement('span');
				L.pre.className = 'pre';
				L.pre.textContent = '$ ';
				el.appendChild(L.pre);
			}
			L.textEl = document.createElement('span');
			L.textEl.className = 'text';
			el.appendChild(L.textEl);
			L.cursor = document.createElement('span');
			L.cursor.className = 'cursor';
			L.cursor.style.visibility = 'hidden';
			el.appendChild(L.cursor);
			term.appendChild(el);
			L.el = el;
		}
		return true;
	};

	// Every frame is a pure function of time; no CSS animation anywhere. This is
	// card.mjs's render, with its clamp now the shared F.clamp (the same three
	// arguments, the same order).
	window.render = function (t) {
		let last = -1;
		for (let i = 0; i < LINES.length; i++) {
			const L = LINES[i];
			if (t < L.at) {
				L.el.style.display = 'none';
				continue;
			}
			L.el.style.display = 'block';
			last = i;
			const n = L.type
				? F.clamp(Math.floor((t - L.at) * TYPE_SPEED), 0, L.text.length)
				: L.text.length;
			L.textEl.textContent = L.text.slice(0, n);
		}
		for (let i = 0; i < LINES.length; i++) {
			const L = LINES[i];
			if (i !== last) {
				L.cursor.style.visibility = 'hidden';
				continue;
			}
			// The cursor sits at the end of the newest line: solid while that line
			// types, then blinking, and it keeps blinking after the last line.
			const settle = L.at + (L.type ? L.text.length / TYPE_SPEED : 0);
			const typing = L.type && t < settle;
			const on = typing ? true : Math.floor((t - settle) / 0.5) % 2 === 0;
			L.cursor.style.visibility = on ? 'visible' : 'hidden';
		}
	};
})();
