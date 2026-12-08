// The replay's own state, kept out of the view: what is on screen, what is waiting for an answer,
// and what the visitor has said to it. The component draws this and passes on what the visitor
// does; nothing here knows about the page beyond the sink it writes to and the session list.
//
// The fields the view reads are runes, so the view is updated by reading them and nothing else:
// there is no change event to remember to fire.
import type { Session } from '#lib/sessions.js';
import { loadCast, type Cast } from './cast.js';
import { HOLD_END, Replay, type ReplaySink, type ReplayState } from './replay.js';
import type { PressedKey } from './types.js';

/** How long a call waits before the replay answers it for a visitor who does not. */
const ANSWERED_FOR_YOU = 9;
/** How long a pressed key stays on the deck. */
const KEY_LINGERS = 1600;

export class TerminalController {
	// What the view draws.
	status = $state<ReplayState>('idle');
	gate = $state<string | null>(null);
	answeredForYou = $state(false);
	position = $state(0);
	duration = $state(0);
	pressed = $state<PressedKey[]>([]);
	/** The emulator holds a frame; until then the poster is what shows. */
	live = $state(false);
	failed = $state(false);

	/**
	 * Called once a cast is in hand and before it is played, so that the grid can be made the
	 * cast's size. The view sets it; without it the emulator keeps the size it was opened at.
	 */
	oncast: ((cast: Cast) => void) | undefined;

	private replay: Replay | undefined;
	// A cache of the casts already fetched. It is read and written only inside methods and
	// nothing in the view depends on it, so a plain Map is what it wants.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	private readonly casts = new Map<string, Cast>();
	/** Which load is the latest, so that a slow one cannot land over a newer session. */
	private generation = 0;
	private inView = false;
	// A pause is the visitor's: scrolling away and back does not start the replay over.
	private userPaused = false;
	// What "always" was said for, kept the way the TUI keeps it: that tool does not ask again this run.
	private alwaysFor: string | null = null;
	private answerTimer = 0;
	private holdTimer = 0;
	private keyTimer = 0;
	private nextKey = 0;

	constructor(
		private readonly sink: ReplaySink,
		private readonly sessions: Session[]
	) {}

	/** The shell has no "always": a command is arbitrary, so it asks every time. */
	get alwaysOffered(): boolean {
		return this.gate !== null && !this.gate.startsWith('shell ');
	}

	get ready(): boolean {
		return this.replay !== undefined;
	}

	get waiting(): boolean {
		return this.status === 'waiting';
	}

	get positionSeconds(): number {
		return this.position;
	}

	/** Load a session and start it, unless its screen is out of view. */
	async load(id: string): Promise<void> {
		const which = this.sessions.find((candidate) => candidate.id === id);
		if (!which) return;
		const generation = ++this.generation;
		let cast = this.casts.get(id);
		try {
			if (!cast) {
				cast = await loadCast(which.src);
				this.casts.set(id, cast);
			}
		} catch (error) {
			console.error('The session could not be loaded.', error);
			this.failed = true;
			return;
		}
		// A newer session was asked for while this one was loading: this one is not wanted.
		if (generation !== this.generation) return;

		this.replay?.destroy();
		this.oncast?.(cast);
		const replay = new Replay(this.sink, cast);
		this.replay = replay;
		replay.onChange = (next) => {
			this.status = next;
			if (next === 'ended') this.hold();
		};
		replay.onGate = (text) => this.ask(text);
		replay.onKey = (key) => this.pressedNow(key);
		replay.onProgress = (at, of) => {
			this.position = at;
			this.duration = of;
		};
		this.live = true;
		this.userPaused = false;
		this.alwaysFor = null;
		replay.restart();
		// A session loaded while its screen is out of view holds its first frame until the screen
		// is scrolled to, rather than playing to nobody.
		if (!this.inView) replay.pause();
	}

	/** The screen came into view, or went out of it. */
	setInView(inView: boolean): void {
		this.inView = inView;
		const replay = this.replay;
		if (!replay) return;
		if (inView && !this.userPaused) replay.play();
		if (!inView) replay.pause();
	}

	/** The answer to the call that waits: `y` once, `a` for the rest of the run. */
	allow(key = 'y'): void {
		if (key === 'a' && !this.alwaysOffered) return;
		clearTimeout(this.answerTimer);
		this.userPaused = false;
		if (key === 'a') this.alwaysFor = this.gate?.split(' ')[0] ?? null;
		if (this.replay?.approve()) this.pressedNow(key);
	}

	/**
	 * A pause is kept across scrolling; a start by hand is the visitor's, so the system's wish for
	 * stillness no longer holds it. From the end it starts over, and a new run asks again.
	 */
	toggle(): void {
		const replay = this.replay;
		if (!replay) return;
		if (replay.state === 'ended') this.alwaysFor = null;
		this.userPaused = replay.state === 'playing';
		replay.toggle();
	}

	/** Asked for by name, so that a new session starts over rather than pausing. */
	pick(): void {
		this.userPaused = false;
	}

	seek(to: number): void {
		this.replay?.seek(to);
	}

	/** Step forward or back from where the replay is, for the arrow keys. */
	step(seconds: number): void {
		if (this.replay) this.replay.seek(this.replay.position + seconds);
	}

	setSpeed(speed: number): void {
		if (this.replay) this.replay.speed = speed;
	}

	destroy(): void {
		this.replay?.destroy();
		this.replay = undefined;
		clearTimeout(this.answerTimer);
		clearTimeout(this.holdTimer);
		clearTimeout(this.keyTimer);
	}

	// A call that waits stops the clock until it is answered, or until it is answered for the
	// visitor. Already said "always" for this tool: it goes through, as it would in the TUI.
	private ask(text: string | null): void {
		this.gate = text;
		clearTimeout(this.answerTimer);
		if (text === null) return;
		this.answeredForYou = false;
		if (this.alwaysFor && text.startsWith(this.alwaysFor + ' ')) {
			this.replay?.approve();
			return;
		}
		this.answerTimer = window.setTimeout(() => {
			if (this.replay?.approve()) this.answeredForYou = true;
		}, ANSWERED_FOR_YOU * 1000);
	}

	// The last screen is held for a moment, then the session starts over.
	private hold(): void {
		clearTimeout(this.holdTimer);
		this.holdTimer = window.setTimeout(() => {
			this.alwaysFor = null;
			if (this.replay && this.inView && !this.userPaused) this.replay.restart();
		}, HOLD_END * 1000);
	}

	private pressedNow(key: string): void {
		this.pressed = [...this.pressed, { key, id: this.nextKey++ }];
		clearTimeout(this.keyTimer);
		this.keyTimer = window.setTimeout(() => {
			this.pressed = [];
		}, KEY_LINGERS);
	}
}
