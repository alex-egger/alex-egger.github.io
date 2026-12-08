// The screen is a window on a pane that may be wider than it is, and this says so: to the
// stylesheet, which shows the hint under the frame, and to the keyboard, which gets a stop it can
// scroll from. A window wider than the page is reachable by pointer alone unless it can be focused.

/** Watches the screen and marks it while its pane is wider. Returns the stop. */
export function watchPane(screen: HTMLElement): () => void {
	const update = () => {
		const scrolls = screen.scrollWidth > screen.clientWidth + 1;
		screen.toggleAttribute('data-scrolls', scrolls);
		if (!scrolls) {
			screen.removeAttribute('tabindex');
			screen.removeAttribute('role');
			screen.removeAttribute('aria-label');
			return;
		}
		screen.tabIndex = 0;
		screen.setAttribute('role', 'group');
		screen.setAttribute(
			'aria-label',
			'refinery session, wider than the screen: scroll it sideways for the rest'
		);
	};
	const observer = new ResizeObserver(update);
	observer.observe(screen);
	update();
	return () => observer.disconnect();
}
