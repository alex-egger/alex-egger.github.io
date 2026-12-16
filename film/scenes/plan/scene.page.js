// The plan scene's page: the terminal table, its furniture, and the shared
// typed ask, all on the site's ink with the card's grain. prep builds the DOM
// once and fits the block to the content box: the block is a whole screen, so
// it reads the safe area itself and centres in what is left once the caption
// and the chain header have their band at the top and the readout has its band
// at the foot. render(t) touches styles and text only, so any frame is
// reproducible from its own time. The plan arrives on F.plan before prep runs.
'use strict';

(function () {
	const F = window.F;
	// The band the furniture keeps at the top (caption 30, chain header 36) and
	// the readout's own height at the foot, on the 1080 design grid; and the gap
	// between the block and the ask panel, and the block's sixteen line slots:
	// prompt, header, ten tracks, the sketch's blank, route, steps, asks.
	const HEAD_CLEAR = 72;
	const FOOT_CLEAR = 60;
	const PANEL_GAP = 6;
	const SLOTS = 16;

	let PLAN = null;
	let LINES = [];
	let PROMPT = null;
	let CHAIN = null;
	let READOUT = null;
	let ASK = null;

	window.prep = function () {
		const plan = (PLAN = F.plan);
		const W = F.W;
		const H = F.H;
		const S = H / 1080;
		const stage = F.stage;
		stage.style.background = F.INK;
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
#plan {
  position: absolute; white-space: pre;
  font-family: '${F.FONT}', monospace; font-weight: 500;
  font-size: ${plan.font}px;
}
.lline { display: none; position: relative; }
.ltext { color: ${F.PAPER}; }
.head > .ltext { color: ${F.MUTED}; }
.row > .lstatus { color: ${F.PAPER}; }
.row.mark > .lstatus { color: ${F.LIME}; }
.lpre { color: ${F.LIME}; }
.lbar { position: absolute; background: ${F.LIME}; }
</style>`
		);

		// The grain first, so the text stands over it, as the card lays it out.
		F.grain(stage);

		// The furniture, the library's own, so the safe area moves it.
		F.caption(stage, plan.caption);
		CHAIN = F.chain(stage, plan.chain.steps);
		READOUT = F.readout(stage, plan.readout);

		// The ask panel is built before the layout so its real height, with the
		// fonts loaded, can sit in the fit. It starts hidden, and offsetHeight of
		// a hidden subtree is zero, so unhide briefly to measure.
		ASK = F.ask(stage, plan.ask, S);
		ASK.panel.style.display = 'block';
		const panelH = ASK.panel.offsetHeight;
		ASK.panel.style.display = 'none';

		// The block's own width needs the real face: one measured advance, then
		// the longest line's length in characters.
		const measure = document.createElement('span');
		measure.style.cssText =
			`position:absolute;visibility:hidden;white-space:pre;font-family:'${F.FONT}',monospace;` +
			`font-weight:500;font-size:${plan.font}px`;
		measure.textContent = 'M'.repeat(8);
		stage.appendChild(measure);
		const charW = measure.offsetWidth / 8;
		stage.removeChild(measure);
		const lineChars = Math.max(
			2 + plan.prompt.text.length,
			plan.header.text.length,
			...plan.rows.map((r) => r.head.length + r.status.length),
			...plan.summary.map((s) => s.text.length)
		);

		// The fit: sixteen line slots, the gap and the panel, inside the content
		// box between the furniture's two bands. The leading yields to the box,
		// between a crushed 1.1 and the card's airy 1.35.
		const boxTop = F.frame.top + HEAD_CLEAR * S;
		const boxBottom = H - F.frame.bottom - FOOT_CLEAR * S;
		const rawPitch = (boxBottom - boxTop - PANEL_GAP * S - panelH) / SLOTS;
		const lh = Math.round(F.clamp(rawPitch / plan.font, 1.1, 1.35) * 100) / 100;
		const pitch = plan.font * lh;
		const groupH = SLOTS * pitch + PANEL_GAP * S + panelH;
		const top = boxTop + (boxBottom - boxTop - groupH) / 2;
		const left = (W - lineChars * charW) / 2;
		const barTop = (pitch - 22 * S) / 2;

		const block = document.createElement('div');
		block.id = 'plan';
		block.style.lineHeight = String(lh);
		block.style.left = left + 'px';
		block.style.top = top + 'px';
		stage.appendChild(block);

		const line = (cls) => {
			const el = document.createElement('div');
			el.className = 'lline' + (cls ? ' ' + cls : '');
			block.appendChild(el);
			return el;
		};

		// The prompt line types, the cards' way: the lime `$ `, then the command at
		// 28 characters a second, the block cursor riding its end.
		const promptEl = line();
		const pre = document.createElement('span');
		pre.className = 'lpre';
		pre.textContent = '$ ';
		const textEl = document.createElement('span');
		textEl.className = 'ltext';
		const cursor = document.createElement('span');
		cursor.className = 'cursor';
		cursor.style.visibility = 'hidden';
		promptEl.appendChild(pre);
		promptEl.appendChild(textEl);
		promptEl.appendChild(cursor);
		PROMPT = { textEl, cursor, at: plan.prompt.at, text: plan.prompt.text };
		LINES.push({ el: promptEl, at: plan.prompt.at });

		const headerEl = line('head');
		const headSpan = document.createElement('span');
		headSpan.className = 'ltext';
		headerEl.appendChild(headSpan);
		LINES.push({ el: headerEl, at: plan.header.at, textEl: headSpan, text: plan.header.text });

		for (const r of plan.rows) {
			const el = line('row' + (r.mark ? ' mark' : ''));
			const head = document.createElement('span');
			head.className = 'ltext';
			const status = document.createElement('span');
			status.className = 'lstatus';
			el.appendChild(head);
			el.appendChild(status);
			if (r.mark) {
				// The chosen route's row: a lime bar in the gutter at its left, the
				// mark of state, not a body of lime text.
				const bar = document.createElement('div');
				bar.className = 'lbar';
				bar.style.left = -16 * S + 'px';
				bar.style.top = barTop + 'px';
				bar.style.width = 3 * S + 'px';
				bar.style.height = 22 * S + 'px';
				el.appendChild(bar);
			}
			LINES.push({
				el,
				at: r.at,
				textEl: head,
				text: r.head,
				statusEl: status,
				status: r.status
			});
		}

		// The sketch's blank line between the table and the route block: a space
		// on its own line, always there, so the slots stay sixteen.
		const gap = line();
		gap.style.display = 'block';
		gap.textContent = ' ';

		for (const s of plan.summary) {
			const el = line('sum');
			const span = document.createElement('span');
			span.className = 'ltext';
			el.appendChild(span);
			LINES.push({ el, at: s.at, textEl: span, text: s.text });
		}

		// The ask panel stands under the block, its text in line with the block's
		// own left edge (the panel's padding is 10, so its left sits 10 west).
		ASK.panel.style.left = left - 10 * S + 'px';
		ASK.panel.style.top = top + SLOTS * pitch + PANEL_GAP * S + 'px';
		return true;
	};

	// render(t): the prompt types and its cursor rides, the lines arrive at their
	// times, and the furniture runs on its own clocks. Nothing here changes
	// structure, so a still is exact.
	window.render = function (t) {
		const n = F.clamp(Math.floor((t - PROMPT.at) * F.TYPE_SPEED), 0, PROMPT.text.length);
		PROMPT.textEl.textContent = PROMPT.text.slice(0, n);
		const settle = PROMPT.at + PROMPT.text.length / F.TYPE_SPEED;
		const on = t >= PROMPT.at && (t < settle || Math.floor((t - settle) / 0.5) % 2 === 0);
		PROMPT.cursor.style.visibility = on ? 'visible' : 'hidden';
		for (const L of LINES) {
			if (t < L.at - 1e-9) {
				L.el.style.display = 'none';
				continue;
			}
			L.el.style.display = 'block';
			if (L.textEl) L.textEl.textContent = L.text;
			if (L.statusEl) L.statusEl.textContent = L.status;
		}
		CHAIN.update(t, PLAN.chain.at);
		READOUT.update(t, PLAN.seconds);
		ASK.update(t, 0);
	};
})();
