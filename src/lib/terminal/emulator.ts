// The emulator: an xterm instance sized to the frame it sits in. Everything about the terminal
// emulator itself is here, so that the component holds only what is written to it and when. The
// module is small because the emulator is not: it is imported when the emulator is asked for.
import type { Terminal as XTerm } from '@xterm/xterm';

/** The TUI's own palette, so that the emulator's screen is the same ink as the frame around it. */
const THEME = {
	background: '#171717',
	foreground: '#e4e4e1',
	// The cursor is the site's, not the TUI's: white, like everything else the page draws.
	cursor: '#ffffff',
	cursorAccent: '#171717',
	selectionBackground: '#3a3d42'
} as const;

const COLS = 110;
const ROWS = 24;
/** The size the emulator is built at; it is fitted to the frame as soon as it has one. */
const FONT_SIZE = 15;
/**
 * The screen is 1100 by 496, whatever its width: the type is sized so that the grid is as wide
 * as the screen. The emulator will not set a row closer together than the type's own line, and
 * this type runs a little taller than the frame, so what is left over is scaled away and centred.
 */
const FRAME = 496 / 1100;
const TYPE = "'Geist Mono Variable', ui-monospace, 'DejaVu Sans Mono', Menlo, Consolas, monospace";

let typeface: Promise<unknown> | undefined;

/** The type first, so that the emulator measures its cells with it. */
function loadTypeface(): Promise<unknown> {
	if (!document.fonts) return Promise.resolve();
	typeface ??= Promise.race([
		document.fonts.load(`${FONT_SIZE}px 'Geist Mono Variable'`),
		new Promise((resolve) => setTimeout(resolve, 1500))
	]);
	return typeface;
}

/**
 * How wide a cell is for this type, measured the way the emulator measures it: as wide as its
 * widest letter. Asked of the type itself, so that it does not depend on what the emulator has
 * measured or when.
 */
function measureType(): number {
	const context = document.createElement('canvas').getContext('2d');
	if (!context) return 0.6;
	context.font = `20px ${TYPE}`;
	return context.measureText('M').width / 20 || 0.6;
}

/** The emulator, opened in the host. Its grid is the cast's own, and it takes no input of its own. */
export async function createEmulator(host: HTMLElement): Promise<XTerm> {
	await loadTypeface();
	const [{ Terminal }] = await Promise.all([
		import('@xterm/xterm'),
		import('@xterm/xterm/css/xterm.css')
	]);
	const term = new Terminal({
		cols: COLS,
		rows: ROWS,
		fontFamily: TYPE,
		fontSize: FONT_SIZE,
		// The rows as close together as the emulator allows; what is left over is scaled away.
		lineHeight: 1,
		theme: THEME,
		cursorStyle: 'bar',
		cursorBlink: true,
		// A window on the session, as the TUI's own viewport is: what scrolls out is gone.
		scrollback: 0,
		disableStdin: true,
		drawBoldTextInBrightColors: false,
		minimumContrastRatio: 1
	});
	term.open(host);
	return term;
}

/**
 * Fit the grid to the pane it sits in. Called before the frame is drawn, so that the grid is never
 * seen at the wrong size; the observer asks again once the fit is set, and then, nothing having
 * changed, it is at rest.
 *
 * The pane is measured rather than the screen: on a phone the screen is a window on a pane wider
 * than itself, and the type is sized to the pane so that it stays readable inside the window.
 */
export function fitEmulator(term: XTerm, host: HTMLElement): void {
	const width = host.clientWidth;
	const grid = host.querySelector<HTMLElement>('.xterm-screen');
	if (!width || !term.element || !grid?.offsetHeight) return;
	const fontSize = width / (term.cols * measureType());
	// Set only when it changes, so that the observer's second look is the last.
	if (Math.abs((term.options.fontSize ?? 0) - fontSize) > 0.01) term.options.fontSize = fontSize;
	/*
	 * Asked of the emulator's own layout, so that it holds however tall its cells came out.
	 *
	 * The grid is 110 columns at the type's own line, which comes out about five percent taller
	 * than the frame's 1100 by 496, so the drawn grid is scaled to fit. That scale is what puts a
	 * hairline between every pair of block glyphs: each cell is resampled on its own, and at a
	 * fractional scale the cells no longer meet. The alternatives all cost more than the seam does
	 * — the emulator will not set a row closer than the type's own line, so the rows cannot be
	 * tightened to fit, and letting the frame grow to the grid would crop the posters, which are
	 * drawn at 1100 by 496. A renderer with custom glyphs would draw the blocks as cell-filling
	 * shapes; the DOM renderer, which is what this builds, draws them with the font.
	 */
	const scale = (width * FRAME) / grid.offsetHeight;
	term.element.style.transform = scale < 0.999 ? `scale(${scale})` : '';
	term.element.style.transformOrigin = 'top left';
	const left = (width - grid.offsetWidth * scale) / 2;
	term.element.style.left = left > 0.5 ? `${left}px` : '';
}
