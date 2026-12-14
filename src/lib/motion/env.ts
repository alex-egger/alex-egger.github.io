// What the page may ask of this browser: whether the system wants less movement, or the connection
// is slow or paying for data. Any of them means the page arrives whole and still. All are asked of
// the browser, so there is nothing to ask while the page is being built.

export function prefersReducedMotion(): boolean {
	return (
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

export function savesData(): boolean {
	if (typeof navigator === 'undefined') return false;
	return navigator.connection?.saveData === true;
}

/**
 * A connection the browser itself calls 2G or slow 2G. It is an estimate, and only some browsers
 * give one; where none is given, a clip plays as it does anywhere. 3G is left to play. The files
 * are small enough to stream there, and a browser that has not measured its line reports 3G: one
 * embedded in a desktop app did, on a fast machine, and with 3G included every clip stood still.
 */
export function slowConnection(): boolean {
	if (typeof navigator === 'undefined') return false;
	const type = navigator.connection?.effectiveType;
	return type === 'slow-2g' || type === '2g';
}

/** Whether a clip stays a still on this visit: less movement asked for, data saved, or a slow line. */
export function staysStill(): boolean {
	return prefersReducedMotion() || savesData() || slowConnection();
}
