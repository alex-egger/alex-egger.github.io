// The trace scene's page: the DOM and the geometry are built once in prep, and
// render(t) moves styles, attributes and text only, so any frame is a pure function of
// its time. The plan arrives on F.plan before prep runs; the safe area arrives on
// F.frame, and everything here is laid out inside that box: the axis sits below the
// caption and the chain header, the strip sits above the foot readout, and both give
// way when a reel frames the clip.
//
// Everything the screen says comes from the cue. The scene derives the fan-out's
// connectors, the strip, and the foot readout's counts from the plan, and the one check
// that needs the real font lives here: a label that would touch another label, cross
// another bar of its lane, or run past the content box stops the render naming the time
// and the two things.
'use strict';

(function () {
	const F = window.F;

	// Sizes on the 1080 design grid, the grid the frame is drawn and checked against.
	const PAD = 44; // the site's margin, the caption's and the readout's own
	const GUTTER = 170; // the left gutter that holds the agents' names
	const HEAD = 122; // content top to the axis line, below the caption and the chain
	const TYPE_PX = 26; // the floor the drawing rules set: nothing reads smaller
	const BAR_H = 44;
	const ASK_H = 76; // an ask is taller: its label takes two lines
	const SQ = 26; // the strip's squares
	const STRIP_ROW = 38;
	const ROW_GAP = 36; // lanes to the strip
	const FOOT_GAP = 84; // strip to the content box foot, clear of the readout
	const CLEAR = 8; // the least space two labels keep from each other
	const FADE = 0.12; // the short fade everything rides in on
	const FAN_T = 0.14; // how long the connectors take to run out from the plan bar
	// Faint lime fill under a running bar: F.LIME at about a tenth.
	const LIME_FILL = 'rgba(223, 241, 64, 0.12)';
	// The playhead is "now", marked quietly so it never argues with the lime state.
	const NOW_LINE = 'rgba(255, 255, 255, 0.32)';

	let P = null;
	let view = null;
	let steps = [];
	let ticks = [];
	let squares = [];
	let conn = null;
	let playhead = null;
	let chain = null;
	let foot = null;
	let total = 0;

	const ease = (p) => 1 - Math.pow(1 - p, 3);

	// An ask's label breaks into two lines at the space nearest its middle, so the
	// question keeps its shape in a bar that is only a moment wide.
	function splitLabel(label) {
		const words = label.split(' ');
		if (words.length < 2) return [label, ''];
		let best = 1;
		let bestScore = Infinity;
		for (let i = 1; i < words.length; i++) {
			const a = words.slice(0, i).join(' ').length;
			const b = words.slice(i).join(' ').length;
			if (Math.abs(a - b) < bestScore) {
				bestScore = Math.abs(a - b);
				best = i;
			}
		}
		return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
	}

	window.prep = function () {
		P = F.plan;
		const W = F.W;
		const H = F.H;
		const stage = document.getElementById('stage');
		stage.style.background = F.INK;

		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.trace-bar { position: absolute; box-sizing: border-box; border: 2px solid ${F.LIME}; border-radius: 2px; }
.aline { display: block; }
.tcur { display: inline-block; width: 1ch; height: 1.1em; background: ${F.LIME}; vertical-align: -0.18em; }
.trace-sq { position: absolute; box-sizing: border-box; border: 1px solid ${F.LINE}; }
</style>`
		);

		// The content box: the axis sits below the furniture at the head, the strip
		// stands above the furniture at the foot, and the lanes share what is left.
		const top = F.frame.top;
		const bottomEdge = H - F.frame.bottom;
		const px0 = PAD + GUTTER;
		const px1 = W - PAD;
		const plotW = px1 - px0;
		const x = (t) => px0 + (F.clamp(t, 0, P.seconds) / P.seconds) * plotW;
		const nA = P.agents.length;
		const yA = top + HEAD;
		const stripH = nA * STRIP_ROW - (STRIP_ROW - SQ);
		const stripBottom = bottomEdge - FOOT_GAP;
		const stripTop = stripBottom - stripH;
		const yR0 = yA + 20 + 33 + 16; // the axis line, then the tick numbers, then a gap
		const rowH = Math.floor((stripTop - ROW_GAP - yR0) / nA);
		const laneY = (i) => yR0 + i * rowH + rowH / 2;
		view = { x, px0, px1, yA, stripTop, stripBottom, laneY };

		// The card's faint grain, first, so everything stands over it.
		F.grain(stage);

		// The marks live in one SVG under the bars: the axis, the lane hairlines, the
		// playhead, the connectors, the denial strikes and the done ticks.
		const svg = F.svgEl('svg', { width: W, height: H }, stage);
		svg.style.position = 'absolute';
		svg.style.inset = '0';

		F.svgEl('line', { x1: px0, y1: yA, x2: px1, y2: yA, stroke: F.LINE, 'stroke-width': 1 }, svg);
		const half = Math.round(P.seconds * 2);
		for (let s = 0; s <= half; s++) {
			const tk = s / 2;
			const len = s % 2 === 0 ? 14 : 8; // whole seconds reach a little further
			F.svgEl(
				'line',
				{ x1: x(tk), y1: yA, x2: x(tk), y2: yA + len, stroke: F.MUTED, 'stroke-width': 1 },
				svg
			);
		}
		for (let i = 0; i < nA; i++) {
			F.svgEl(
				'line',
				{ x1: px0, y1: laneY(i), x2: px1, y2: laneY(i), stroke: F.LINE, 'stroke-width': 1 },
				svg
			);
		}
		playhead = F.svgEl(
			'line',
			{ x1: px0, y1: yA, x2: px0, y2: stripBottom, stroke: NOW_LINE, 'stroke-width': 1 },
			svg
		);

		// The bars and their labels, lane by lane in time order.
		const names = [];
		for (let i = 0; i < nA; i++) names.push(F.haloText(stage, TYPE_PX, P.agents[i].name));
		const laneBars = Array.from({ length: nA }, () => []);
		const axisNums = [];
		for (let s = 0; s <= half; s++) {
			const el = F.haloText(stage, TYPE_PX, (s / 2).toFixed(1));
			el.style.color = F.MUTED;
			axisNums.push({ el, at: x(s / 2), edge: s === 0 ? 'first' : s === half ? 'last' : 'mid' });
		}

		for (let i = 0; i < nA; i++) {
			for (const st of P.agents[i].steps) {
				const rec = {
					...st,
					lane: i,
					bx: x(st.from),
					bw: x(st.to) - x(st.from),
					barH: st.kind === 'ask' ? ASK_H : BAR_H,
					bar: null,
					lab: null,
					cur: null,
					ans: null,
					strike: null
				};
				if (st.kind === 'tick') {
					// The orchestrator's done is a lime tick on its lane, not a bar.
					ticks.push({
						step: st,
						el: F.svgEl(
							'rect',
							{
								x: rec.bx - 2,
								y: laneY(i) - 14,
								width: 4,
								height: 28,
								fill: F.LIME,
								opacity: 0
							},
							svg
						)
					});
					steps.push(rec);
					continue;
				}
				laneBars[i].push({ x0: rec.bx, x1: rec.bx + rec.bw, label: st.label });
				const bar = F.div('trace-bar', stage);
				bar.style.left = rec.bx + 'px';
				bar.style.top = laneY(i) - rec.barH / 2 + 'px';
				bar.style.height = rec.barH + 'px';
				bar.style.width = '0px';
				bar.style.display = 'none';
				rec.bar = bar;

				// The label is measured and placed after the whole lane is built, so it
				// can only be positioned once every bar it must keep clear of exists.
				const lab = F.haloText(stage, TYPE_PX);
				if (st.kind === 'ask') {
					const [l1, l2] = splitLabel(st.label);
					const top1 = F.div('aline', lab);
					top1.textContent = l1;
					const top2 = F.div('aline', lab);
					const q = document.createElement('span');
					q.textContent = l2;
					const cur = document.createElement('span');
					cur.className = 'tcur';
					cur.style.visibility = 'hidden';
					const ans = document.createElement('span');
					ans.textContent = st.answer;
					ans.style.color = st.answer === 'y' ? F.LIME : F.MUTED;
					ans.style.visibility = 'hidden';
					top2.appendChild(q);
					top2.appendChild(cur);
					top2.appendChild(ans);
					rec.cur = cur;
					rec.ans = ans;
					if (st.answer === 'n') {
						// The denial strike: the ask answered no reads as cancelled, not done.
						rec.strike = F.svgEl(
							'line',
							{
								x1: rec.bx + 5,
								y1: laneY(i) - ASK_H / 2 + 7,
								x2: rec.bx + rec.bw - 5,
								y2: laneY(i) + ASK_H / 2 - 7,
								stroke: F.MUTED,
								'stroke-width': 2,
								opacity: 0
							},
							svg
						);
					}
				} else {
					lab.textContent = st.label;
				}
				rec.lab = lab;
				steps.push(rec);
			}
		}

		// The fan-out: thin lime connectors run from the end of the orchestrator's
		// step (the plan) down to each agent's first bar, and land just above it with
		// a small arrowhead.
		if (P.fanOut) {
			const src = P.agents[P.fanOut.agent].steps[P.fanOut.step];
			const sx = x(src.to);
			const sy = laneY(P.fanOut.agent);
			const arms = P.fanOut.targets.map((ti) => {
				const tx = x(P.agents[ti].steps[0].from);
				const ty = laneY(ti) - BAR_H / 2 - 6;
				const dx = tx - sx;
				const dy = ty - sy;
				const len = Math.sqrt(dx * dx + dy * dy);
				const line = F.svgEl(
					'line',
					{ x1: sx, y1: sy, x2: sx, y2: sy, stroke: F.LIME, 'stroke-width': 1.5 },
					svg
				);
				const arrow = F.svgEl(
					'path',
					{
						d: `M ${tx - 5} ${ty - 7} L ${tx} ${ty} L ${tx + 5} ${ty - 7}`,
						fill: 'none',
						stroke: F.LIME,
						'stroke-width': 2,
						opacity: 0
					},
					svg
				);
				return { tx, ty, dx, dy, len, line, arrow };
			});
			conn = { sx, sy, at: src.to, arms, max: Math.max(...arms.map((a) => a.len)) };
		}

		// The strip: a small square per step, in a row per agent, sitting at the
		// moment that step finishes. Squares nudge right rather than overlap.
		for (let i = 0; i < nA; i++) {
			let prevRight = -Infinity;
			for (const st of P.agents[i].steps) {
				const el = F.div('trace-sq', stage);
				el.style.width = SQ + 'px';
				el.style.height = SQ + 'px';
				el.style.top = stripTop + i * STRIP_ROW + 'px';
				let left = x(st.kind === 'tick' ? st.from : st.to) - SQ / 2;
				if (left < prevRight + CLEAR) left = prevRight + CLEAR;
				// A step that ends on the clip's last instant sits centred on the plot's
				// right edge; the square is pulled back inside rather than refused.
				if (left + SQ > px1) left = px1 - SQ;
				if (left < prevRight + CLEAR) {
					throw new Error(
						`${P.cue}: at ${st.to}s: the strip square for "${st.label}" runs past the ` +
							`content box on agent "${P.agents[i].name}"`
					);
				}
				el.style.left = left + 'px';
				prevRight = left + SQ;
				squares.push({ step: st, el });
			}
		}

		// The furniture, from the library, so the safe area moves it.
		F.caption(stage, P.caption);
		chain = F.chain(stage, P.chain);
		const ro = F.readout(stage, {
			left: [
				['agents', '0'],
				['steps', '0'],
				['asks', '0'],
				['denied', '0']
			],
			task: [0, 100]
		});
		foot = ro.el.querySelectorAll('b');
		total = steps.length;

		// Placement, now that the real font is loaded and every box exists. Names go
		// in the gutter first, then each label takes the first placement that keeps
		// CLEAR from everything placed on its lane and never crosses another bar.
		const placed = Array.from({ length: nA }, () => []);
		for (let i = 0; i < nA; i++) {
			const el = names[i];
			const w = el.offsetWidth;
			const left = px0 - 24 - w;
			el.style.left = left + 'px';
			el.style.top = laneY(i) - el.offsetHeight / 2 + 'px';
			placed[i].push({ x0: left, x1: left + w, what: `the name "${P.agents[i].name}"` });
		}
		for (let s = 0; s < axisNums.length; s++) {
			const { el, at, edge } = axisNums[s];
			const w = el.offsetWidth;
			const left = edge === 'first' ? at : edge === 'last' ? at - w : at - w / 2;
			el.style.left = left + 'px';
			el.style.top = yA + 20 + 'px';
		}
		for (const rec of steps) {
			if (!rec.lab) continue;
			const w = rec.lab.offsetWidth;
			const h = rec.lab.offsetHeight;
			const mine = laneBars[rec.lane].find((r) => r.label === rec.label && r.x0 === rec.bx);
			const cands = [];
			if (rec.kind === 'ask') {
				// A two-line ask label sits inside its bar or nowhere.
				if (w + 24 <= rec.bw) cands.push(rec.bx + 12);
			} else {
				if (w + 24 <= rec.bw) cands.push(rec.bx + 12);
				cands.push(rec.bx + rec.bw + 12);
				cands.push(rec.bx + rec.bw - 12 - w);
				cands.push(rec.bx - 12 - w);
			}
			let reason = null;
			let left = null;
			for (const c of cands) {
				const x1 = c + w;
				if (c < PAD || x1 > px1) {
					reason = { box: true };
					continue;
				}
				const hit = placed[rec.lane].find((b) => c < b.x1 + CLEAR && x1 > b.x0 - CLEAR);
				if (hit) {
					reason = { what: hit.what };
					continue;
				}
				const cross = laneBars[rec.lane].find((r) => r !== mine && c < r.x1 && x1 > r.x0);
				if (cross) {
					reason = { what: `the bar "${cross.label}"` };
					continue;
				}
				left = c;
				break;
			}
			if (left === null) {
				const msg =
					reason && !reason.box
						? `at ${rec.from}s: label "${rec.label}" touches ${reason.what} on agent "${P.agents[rec.lane].name}"`
						: `at ${rec.from}s: label "${rec.label}" runs past the content box on agent "${P.agents[rec.lane].name}"`;
				throw new Error(`${P.cue}: ${msg}`);
			}
			rec.lab.style.left = left + 'px';
			rec.lab.style.top = laneY(rec.lane) - h / 2 + 'px';
			placed[rec.lane].push({ x0: left, x1: left + w, what: `label "${rec.label}"` });
		}
		return true;
	};

	// render(t): styles, attributes and text only. Every figure on the screen is
	// derived from the cue and the time.
	window.render = function (t) {
		chain.update(t, P.phases);
		const phx = view.x(t);
		playhead.setAttribute('x1', phx);
		playhead.setAttribute('x2', phx);

		if (conn) {
			const drawn = ease(F.clamp((t - conn.at) / FAN_T, 0, 1)) * conn.max;
			for (const a of conn.arms) {
				const d = Math.min(a.len, drawn);
				a.line.setAttribute('x2', conn.sx + (a.dx * d) / a.len);
				a.line.setAttribute('y2', conn.sy + (a.dy * d) / a.len);
				a.arrow.setAttribute('opacity', drawn >= a.len - 0.5 ? '1' : '0');
			}
		}
		for (const tk of ticks) {
			tk.el.setAttribute('opacity', String(F.clamp((t - tk.step.from) / FADE, 0, 1)));
		}

		let agentsOn = 0;
		let runsDone = 0;
		let asksDone = 0;
		let deniedDone = 0;
		let allDone = 0;
		for (const a of P.agents) {
			if (a.steps[0].from <= t + 1e-9) agentsOn++;
		}
		for (const rec of steps) {
			const on = t >= rec.from - 1e-9;
			if (rec.bar) {
				rec.bar.style.display = on ? 'block' : 'none';
				if (on) {
					rec.bar.style.width = F.clamp(view.x(Math.min(t, rec.to)) - rec.bx, 0, rec.bw) + 'px';
					const done = t >= rec.to - 1e-9;
					rec.bar.style.borderColor = done ? F.MUTED : F.LIME;
					// A running ask stays hollow: it is a wait, not work.
					rec.bar.style.background = done || rec.kind === 'ask' ? 'transparent' : LIME_FILL;
				}
			}
			if (rec.lab) {
				const denied = rec.kind === 'ask' && rec.answer === 'n' && t >= rec.answerAt - 1e-9;
				rec.lab.style.opacity = String(F.clamp((t - rec.from) / FADE, 0, 1) * (denied ? 0.6 : 1));
				if (rec.kind === 'ask') {
					const answered = t >= rec.answerAt - 1e-9;
					const blink = Math.floor((t - rec.from) / 0.5) % 2 === 0;
					rec.cur.style.visibility = !on || answered || !blink ? 'hidden' : 'visible';
					rec.ans.style.visibility = answered ? 'visible' : 'hidden';
				}
				if (rec.strike) {
					rec.strike.setAttribute(
						'opacity',
						String(denied ? F.clamp((t - rec.answerAt) / FADE, 0, 1) : 0)
					);
				}
			}
			if (rec.kind === 'run' && t >= rec.to - 1e-9) runsDone++;
			if (rec.kind === 'ask' && t >= rec.answerAt - 1e-9) asksDone++;
			if (rec.kind === 'ask' && rec.answer === 'n' && t >= rec.answerAt - 1e-9) deniedDone++;
			if (t >= (rec.kind === 'tick' ? rec.from : rec.to) - 1e-9) allDone++;
		}

		for (const sq of squares) {
			const st = sq.step;
			const doneAt = st.kind === 'tick' ? st.from : st.to;
			let border = F.LINE;
			let bg = 'transparent';
			if (st.kind === 'ask' && st.answer === 'n' && t >= st.answerAt - 1e-9) {
				border = F.MUTED;
				bg = F.MUTED;
			} else if (t >= doneAt - 1e-9) {
				border = F.LIME;
				bg = F.LIME;
			} else if (t >= st.from - 1e-9) {
				border = F.LIME;
			}
			sq.el.style.borderColor = border;
			sq.el.style.background = bg;
		}

		foot[0].textContent = String(agentsOn);
		foot[1].textContent = String(runsDone);
		foot[2].textContent = String(asksDone);
		foot[3].textContent = String(deniedDone);
		foot[4].textContent = Math.round((100 * allDone) / total) + '%';
	};
})();
