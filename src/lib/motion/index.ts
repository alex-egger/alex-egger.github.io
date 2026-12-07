// All the movement on a page, mounted once the page is live and again after every navigation.
// None of it is needed to read the page: the markup holds every word and every figure.
import { countUp } from './count.js';
import { prefersReducedMotion, savesData } from './env.js';
import { readout } from './readout.js';
import { reveal, type Cleanup } from './reveal.js';

const noop: Cleanup = () => {};

export function mountMotion(): Cleanup {
	// With reduced motion the stylesheet has already put everything back; nothing is started.
	if (prefersReducedMotion()) return noop;
	const cleanups = [reveal(document, !savesData()), countUp(document), readout()];
	// The script is here, so the stylesheet can stand its watch down.
	document.documentElement.classList.add('motion');
	return () => cleanups.forEach((cleanup) => cleanup());
}
