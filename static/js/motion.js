// The little the site needs a script for. The hero waits for its type and then arrives, the
// headline resolving out of noise the way the TUI's splash does. Sections come in as they are
// scrolled to, numbers count up, the clips play only while they are on screen, and the readout
// keeps track of where you are.
//
// All of it is extra. Nothing is hidden unless the js class is on the root, which one line in the
// head puts there, and the stylesheet shows the page again by itself if this never arrives. With
// motion turned down in the system settings, the stylesheet has already put everything back.
(() => {
	const root = document.documentElement;
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	const NOISE = ".,:;iIljtf1!|'=+-*<>/#%&abcdefghmnoprstuvwxz023456789";

	const show = (el) => el.classList.add('in');
	const all = [...document.querySelectorAll('[data-in], [data-in-children] > *')];
	const kin = new Set(all);
	// Siblings that arrive together take turns.
	for (const el of all) {
		let i = 0;
		for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
			if (kin.has(s)) i++;
		}
		if (i) el.style.setProperty('--i', i);
	}

	// What is on screen at the start waits for the type, or for 600 ms, and comes in together.
	const fold = innerHeight * 0.9;
	const first = all.filter((el) => el.getBoundingClientRect().top < fold);
	first.forEach((el, i) => el.style.setProperty('--i', i));
	const headline = document.querySelector('[data-decode]');
	const fonts = document.fonts ? document.fonts.ready.then(() => true) : Promise.resolve(false);
	const late = new Promise((r) => setTimeout(() => r(false), 600));
	Promise.race([fonts, late])
		.then((setType) => {
			first.forEach(show);
			// Arrived after the page had been read for a while, the headline stays as it is.
			if (setType && performance.now() < 2500) decode(headline);
			else headline?.classList.add('ready');
		})
		.catch(() => {
			first.forEach(show);
			headline?.classList.add('ready');
		});

	// The rest comes in as it is scrolled to.
	const seen = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (e.isIntersecting) {
					show(e.target);
					seen.unobserve(e.target);
				}
			}
		},
		{ rootMargin: '0px 0px -6% 0px' }
	);
	for (const el of all) if (!first.includes(el)) seen.observe(el);

	// Numbers count up from zero as they come into view. The page itself holds the final figure.
	const counter = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				counter.unobserve(e.target);
				const el = e.target;
				const end = +el.dataset.count;
				const suffix = el.dataset.suffix || '';
				const from = performance.now();
				const tick = (now) => {
					const p = Math.min(1, (now - from) / 1400);
					el.textContent = Math.round(end * (1 - (1 - p) ** 4)) + suffix;
					if (p < 1) requestAnimationFrame(tick);
				};
				requestAnimationFrame(tick);
			}
		},
		{ threshold: 0.5 }
	);
	for (const el of document.querySelectorAll('[data-count]')) {
		if (+el.dataset.count) {
			el.textContent = '0';
			counter.observe(el);
		}
	}

	/*
	 * A clip is fetched once the page has loaded, or, further down, as it comes near, and plays
	 * only while it is on screen. Fetching and arriving can land in either order: the first frame
	 * may come before the load event, in which case the clip is already marked as wanted and starts
	 * the moment it has a source.
	 */
	const clips = navigator.connection?.saveData ? [] : [...document.querySelectorAll('video[data-src]')];
	const wanted = new Set();
	const sync = (v) => {
		if (wanted.has(v) && v.getAttribute('src')) v.play().catch(() => {});
		else v.pause();
	};
	const fetch = (v) => {
		v.src = v.dataset.src;
		sync(v);
	};
	const eager = clips.filter((v) => v.hasAttribute('data-eager'));
	if (document.readyState === 'complete') eager.forEach(fetch);
	else addEventListener('load', () => eager.forEach(fetch), { once: true });
	const near = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				near.unobserve(e.target);
				fetch(e.target);
			}
		},
		{ rootMargin: '600px 0px' }
	);
	for (const v of clips) if (!eager.includes(v)) near.observe(v);
	const onScreen = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (e.isIntersecting) wanted.add(e.target);
				else wanted.delete(e.target);
				sync(e.target);
			}
		},
		{ threshold: 0.15 }
	);
	for (const v of clips) onScreen.observe(v);

	// The readout: which section is on the page, and how far down it is.
	const readout = document.querySelector('[data-readout]');
	if (readout) {
		const [where, howFar] = readout.children;
		const marks = [...document.querySelectorAll('[data-section]')];
		let queued = false;
		const update = () => {
			queued = false;
			// A section is the one on the page once its top is forty percent of the way down.
			const mark = marks.findLast((m) => m.getBoundingClientRect().top < innerHeight * 0.6);
			where.textContent = mark ? mark.dataset.section : readout.dataset.readout;
			howFar.textContent = String(Math.round((scrollY / (root.scrollHeight - innerHeight)) * 100)).padStart(3, '0') + '%';
		};
		addEventListener('scroll', () => {
			if (!queued) {
				queued = true;
				requestAnimationFrame(update);
			}
		}, { passive: true });
		update();
	}

	// The script is here, so the stylesheet can stand its watch down.
	root.classList.add('motion');

	/*
	 * Each character sits in a cell as wide as its own advance in the set text, kerning included,
	 * so the noise holds the layout the finished line will have, and handing the plain text back at
	 * the end moves nothing.
	 */
	function decode(h) {
		if (!h) return;
		const nodes = [];
		const walker = document.createTreeWalker(h, 4);
		while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
		if (!nodes.length) return h.classList.add('ready');

		// Noise glyphs no wider than the cell they land in, so that the scramble stays tidy.
		const ruler = document.createElement('span');
		h.append(ruler);
		const noise = [...NOISE].map((glyph) => {
			ruler.textContent = glyph;
			return [ruler.getBoundingClientRect().width, glyph];
		});
		ruler.remove();

		const cells = [];
		for (const node of nodes) {
			const text = node.data;
			const range = document.createRange();
			const widths = [];
			for (let i = 0; i < text.length; i++) {
				range.setStart(node, i);
				range.setEnd(node, i + 1);
				widths.push(range.getBoundingClientRect().width);
			}
			const built = document.createDocumentFragment();
			let at = 0;
			for (const piece of text.split(/(\s+)/)) {
				if (!piece.trim()) {
					built.append(piece);
					at += piece.length;
					continue;
				}
				const word = document.createElement('span');
				word.className = 'w';
				for (const glyph of piece) {
					const cell = document.createElement('span');
					const width = widths[at++];
					cell.className = 'c';
					cell.style.width = width + 'px';
					cell.textContent = glyph;
					cell.dataset.glyphs = noise.filter(([w]) => w <= width * 1.1).map(([, g]) => g).join('');
					cells.push(cell);
					word.append(cell);
				}
				built.append(word);
			}
			node.replaceWith(built);
		}

		const final = cells.map((c) => c.textContent);
		const from = performance.now();
		h.classList.add('ready');
		const tick = (now) => {
			const t = now - from;
			let done = true;
			for (const [i, c] of cells.entries()) {
				if (c.classList.contains('on')) continue;
				if (t > 160 + (i / cells.length) * 900) {
					c.classList.add('on');
					c.textContent = final[i];
				} else {
					done = false;
					if (Math.random() < 0.4) {
						c.textContent = c.dataset.glyphs[(Math.random() * c.dataset.glyphs.length) | 0] || final[i];
					}
				}
			}
			if (done) return h.querySelectorAll('.w').forEach((w) => w.replaceWith(w.textContent));
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	}
})();
