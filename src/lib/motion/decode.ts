// The headline resolves out of noise, the way the TUI's splash does. Each character sits in a cell
// as wide as its own advance in the set text, kerning included, so the noise holds the layout the
// finished line will have, and handing the plain text back at the end moves nothing.

const NOISE = ".,:;iIljtf1!|'=+-*<>/#%&abcdefghmnoprstuvwxz023456789";

export function decode(headline: HTMLElement | null): () => void {
	if (!headline) return () => {};
	const nodes: Text[] = [];
	const walker = document.createTreeWalker(headline, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) {
		const node = walker.currentNode;
		if (node instanceof Text && node.data.trim()) nodes.push(node);
	}
	if (!nodes.length) return () => {};
	// While the letters scramble each one is a box of its own, which some screen readers take a
	// letter at a time. The headline says its finished sentence instead, and keeps quiet about the
	// boxes until they are plain text again.
	headline.setAttribute('aria-label', headline.textContent?.replace(/\s+/g, ' ').trim() ?? '');
	headline.classList.add('ready');

	// Noise glyphs no wider than the cell they land in, so that the scramble stays tidy.
	const ruler = document.createElement('span');
	headline.append(ruler);
	const noise = [...NOISE].map((glyph) => {
		ruler.textContent = glyph;
		return [ruler.getBoundingClientRect().width, glyph] as const;
	});
	ruler.remove();

	const cells: HTMLSpanElement[] = [];
	const final: string[] = [];
	for (const node of nodes) {
		const text = node.data;
		const range = document.createRange();
		const widths: number[] = [];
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
			word.setAttribute('aria-hidden', 'true');
			for (const glyph of piece) {
				const cell = document.createElement('span');
				const width = widths[at++];
				cell.className = 'c';
				cell.style.width = `${width}px`;
				cell.textContent = glyph;
				cell.dataset.glyphs = noise
					.filter(([w]) => w <= width * 1.1)
					.map(([, g]) => g)
					.join('');
				cells.push(cell);
				final.push(glyph);
				word.append(cell);
			}
			built.append(word);
		}
		node.replaceWith(built);
	}

	let raf = 0;
	const from = performance.now();
	const tick = (now: number) => {
		const t = now - from;
		let done = true;
		for (const [i, cell] of cells.entries()) {
			if (cell.classList.contains('on')) continue;
			if (t > 160 + (i / cells.length) * 900) {
				cell.classList.add('on');
				cell.textContent = final[i];
			} else {
				done = false;
				const glyphs = cell.dataset.glyphs ?? '';
				if (Math.random() < 0.4) {
					cell.textContent = glyphs[(Math.random() * glyphs.length) | 0] || final[i];
				}
			}
		}
		if (done) return finish();
		raf = requestAnimationFrame(tick);
	};
	const finish = () => {
		cancelAnimationFrame(raf);
		for (const [i, cell] of cells.entries()) {
			cell.classList.add('on');
			cell.textContent = final[i];
		}
		headline.querySelectorAll('.w').forEach((word) => word.replaceWith(word.textContent ?? ''));
		headline.removeAttribute('aria-label');
	};
	raf = requestAnimationFrame(tick);
	return finish;
}
