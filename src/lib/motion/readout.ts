// The readout at the edge of a wide window: which section is on the page, and how far down it is.
import type { Cleanup } from './reveal.js';

export function readout(): Cleanup {
	const el = document.querySelector<HTMLElement>('[data-readout]');
	if (!el) return () => {};
	const [where, howFar] = [el.children[0], el.children[1]];
	if (!(where instanceof HTMLElement) || !(howFar instanceof HTMLElement)) return () => {};
	const marks = [...document.querySelectorAll<HTMLElement>('[data-section]')];
	const sheets = [...document.querySelectorAll<HTMLElement>('[data-sheet]')];
	let queued = 0;

	const update = () => {
		queued = 0;
		// A section is the one on the page once its top is forty percent of the way down the window.
		const mark = marks.findLast((m) => m.getBoundingClientRect().top < innerHeight * 0.6);
		where.textContent = mark?.dataset.section ?? el.dataset.readout ?? '';
		// The section on the page is the one thing here that is state, so the stylesheet is told
		// which it is and marks it: the readout and the page agree without either knowing the other.
		for (const candidate of marks) candidate.toggleAttribute('data-current', candidate === mark);
		const page = document.documentElement;
		const of = page.scrollHeight - innerHeight;
		howFar.textContent = `${String(Math.round((of > 0 ? scrollY / of : 1) * 100)).padStart(3, '0')}%`;
		// The readout is fixed to the window, so it does not inherit a sheet's colours. Tell the
		// stylesheet when it is standing over one, and let the stylesheet do the rest.
		const middle = innerHeight / 2;
		el.toggleAttribute(
			'data-over-sheet',
			sheets.some((sheet) => {
				const box = sheet.getBoundingClientRect();
				return box.top < middle && box.bottom > middle;
			})
		);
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
