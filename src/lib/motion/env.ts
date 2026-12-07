// What the page may ask of this browser: whether the system wants less movement, or the connection
// is paying for data. Either one means the page arrives whole and still. Both are asked of the
// browser, so there is nothing to ask while the page is being built.

export function prefersReducedMotion(): boolean {
	return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function savesData(): boolean {
	if (typeof navigator === 'undefined') return false;
	const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
	return connection?.saveData === true;
}
