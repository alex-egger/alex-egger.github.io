// Sections come in as they are scrolled to. What is on screen at the start waits for the type and
// arrives together; siblings take turns.
import { decode } from './decode.js';

export type Cleanup = () => void;

const SHOW = 'in';

export function reveal(root: ParentNode, decodeHeadline: boolean): Cleanup {
	const all = [...root.querySelectorAll<HTMLElement>('[data-in], [data-in-children] > *')];
	const headline = decodeHeadline ? root.querySelector<HTMLElement>('[data-decode]') : null;
	const kin = new Set<Element>(all);
	for (const el of all) {
		let i = 0;
		for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
			if (kin.has(s)) i++;
		}
		if (i) el.style.setProperty('--i', String(i));
	}

	// What is on screen at the start waits for the type, or for 600 ms, and comes in together.
	const fold = innerHeight * 0.9;
	const first = all.filter((el) => el.getBoundingClientRect().top < fold);
	first.forEach((el, i) => el.style.setProperty('--i', String(i)));
	const seen = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add(SHOW);
				seen.unobserve(entry.target);
			}
		},
		{ rootMargin: '0px 0px -6% 0px' }
	);
	for (const el of all) if (!first.includes(el)) seen.observe(el);

	let cancelled = false;
	let finishDecode: Cleanup = () => {};
	const show = () => {
		if (cancelled) return;
		for (const el of first) el.classList.add(SHOW);
		if (headline) {
			// Arrived after the page had been read for a while, the headline stays as it is.
			if (decodeHeadline && performance.now() < 2500) finishDecode = decode(headline);
			else headline.classList.add('ready');
		}
	};
	const fonts = document.fonts ? document.fonts.ready.then(() => true) : Promise.resolve(false);
	const late = new Promise<false>((resolve) => setTimeout(() => resolve(false), 600));
	Promise.race([fonts, late]).then(show, show);

	return () => {
		cancelled = true;
		seen.disconnect();
		finishDecode();
	};
}
