// The readout at the edge of a wide window: which section is on the page, and how far down it is.
import type { Cleanup } from './reveal.js';

export function readout(): Cleanup {
	const el = document.querySelector<HTMLElement>('[data-readout]');
	if (!el) return () => {};
	const [where, howFar] = [el.children[0], el.children[1]];
	if (!(where instanceof HTMLElement) || !(howFar instanceof HTMLElement)) return () => {};
	const marks = [...document.querySelectorAll<HTMLElement>('[data-section]')];
	let queued = 0;

	const update = () => {
		queued = 0;
		// A section is the one on the page once its top is forty percent of the way down the window.
		const mark = marks.findLast((m) => m.getBoundingClientRect().top < innerHeight * 0.6);
		where.textContent = mark?.dataset.section ?? el.dataset.readout ?? '';
		const page = document.documentElement;
		const of = page.scrollHeight - innerHeight;
		howFar.textContent = `${String(Math.round(((of > 0 ? scrollY / of : 1) * 100))).padStart(3, '0')}%`;
	};
	const onScroll = () => {
		if (!queued) queued = requestAnimationFrame(update);
	};
	addEventListener('scroll', onScroll, { passive: true });
	addEventListener('resize', onScroll);
	update();

	return () => {
		removeEventListener('scroll', onScroll);
		removeEventListener('resize', onScroll);
		cancelAnimationFrame(queued);
	};
}
