// Numbers count up as they come into view. The page itself holds the final figure, so that is
// what shows with no script and with reduced motion; and it is what a figure falls back to if the
// count is cut short, by a printout or by a tab that stops getting frames.
import type { Cleanup } from './reveal.js';

export function countUp(root: ParentNode): Cleanup {
	const final = new Map<HTMLElement, string>();
	const frames = new Set<number>();
	const timers = new Set<number>();
	const finish = (el: HTMLElement) => {
		const text = final.get(el);
		if (text !== undefined) el.textContent = text;
	};
	// Paper gets the figures as they are, whatever the count had reached.
	const onPrint = () => final.forEach((_, el) => finish(el));
	window.addEventListener('beforeprint', onPrint);

	const counter = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
				counter.unobserve(entry.target);
				run(entry.target);
			}
		},
		{ threshold: 0.5 }
	);

	const run = (el: HTMLElement) => {
		const end = Number(el.dataset.count);
		const suffix = el.dataset.suffix ?? '';
		const from = performance.now();
		let handle = 0;
		let over = false;
		const tick = (now: number) => {
			frames.delete(handle);
			if (over) return;
			const p = Math.min(1, (now - from) / 1400);
			// The figure is written with its thousands separator all the way up, so the last frame does not change its shape.
			el.textContent = `${Math.round(end * (1 - (1 - p) ** 4)).toLocaleString('en-US')}${suffix}`;
			if (p < 1) handle = requestAnimationFrame(tick);
			else over = true;
		};
		handle = requestAnimationFrame(tick);
		frames.add(handle);
		// If the frames stop coming, a tab left in the background, the figure is still the right one.
		timers.add(
			window.setTimeout(() => {
				over = true;
				finish(el);
			}, 1800)
		);
	};

	for (const el of root.querySelectorAll<HTMLElement>('[data-count]')) {
		const end = Number(el.dataset.count);
		if (!end) continue;
		final.set(el, `${end.toLocaleString('en-US')}${el.dataset.suffix ?? ''}`);
		el.textContent = '0';
		counter.observe(el);
	}

	return () => {
		counter.disconnect();
		window.removeEventListener('beforeprint', onPrint);
		for (const frame of frames) cancelAnimationFrame(frame);
		for (const timer of timers) clearTimeout(timer);
		final.forEach((_, el) => finish(el));
	};
}
