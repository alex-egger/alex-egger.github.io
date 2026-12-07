// A cast played back. The screen is the program's own output, byte for byte; what the clock does
// with it is here. A pause longer than a breath is hurried along. Before the first key the session
// is only starting up, so all but a moment of it is applied at once. Where a call waited for an
// answer, the replay waits too, and the answer is yours to give.
import type { Cast, CastEvent } from './cast.js';

export type ReplayState = 'idle' | 'playing' | 'waiting' | 'paused' | 'ended';

/** Where the screen goes. xterm, in the component; anything that takes text in the tests. */
export interface ReplaySink {
	write(data: string): void;
	writeNow(data: string): void;
	reset(): void;
}

/** A pause may run at its own speed up to this long; past it, it is hurried. */
const HELD = 2.2;
/** How much faster a long pause is played. */
const HURRIED = 6;
/** Of the start of a session, before the first key, this much is played; the rest is applied at once. */
export const PREROLL = 1.1;
/** How long the last screen is held before the replay starts over. */
export const HOLD_END = 4;

export class Replay {
	state: ReplayState = 'idle';
	speed = 1;
	onChange: ((state: ReplayState) => void) | undefined;
	onGate: ((text: string | null) => void) | undefined;
	onKey: ((key: string) => void) | undefined;
	onProgress: ((at: number, of: number) => void) | undefined;

	private readonly sink: ReplaySink;
	readonly cast: Cast;

	// When each event is shown, on the playback clock.
	private at: number[] = [];
	private shown = 0;
	private clock = 0;
	private gateAt = -1;
	// The last call that was answered, so that it is not asked twice.
	private answered = -1;
	private frame = 0;
	private last = 0;

	constructor(sink: ReplaySink, cast: Cast) {
		this.sink = sink;
		this.cast = cast;
		this.plan();
	}

	/** The length of the replay on its own clock: long pauses hurried, the waits for an answer left out. */
	get duration(): number {
		return this.at.length ? this.at[this.at.length - 1] : 0;
	}

	get position(): number {
		return this.clock;
	}

	get waitingOn(): string | null {
		if (this.gateAt < 0) return null;
		const event = this.cast.events[this.gateAt];
		return event.kind === 'm' ? (event.data.text ?? '') : null;
	}

	private plan() {
		const events = this.cast.events;
		const first = events.findIndex((event) => event.kind === 'i');
		const start = first < 0 ? 0 : Math.max(0, events[first].t - PREROLL);
		let at = 0;
		let answering = false;
		this.at = events.map((event, i) => {
			if (event.kind === 'm' && event.data.name === 'approval') answering = true;
			let gap = 0;
			if (!answering && event.t > start) {
				const before = i ? Math.max(events[i - 1].t, start) : start;
				gap = Math.max(0, event.t - before);
				if (gap > HELD) gap = HELD + (gap - HELD) / HURRIED;
			}
			if (event.kind === 'i') answering = false;
			at += gap;
			return at;
		});
	}

	play() {
		if (this.state === 'playing' || this.state === 'waiting') return;
		if (this.state === 'ended') return this.restart();
		this.set('playing');
		this.last = performance.now();
		if (!this.frame) this.frame = requestAnimationFrame(this.tick);
	}

	pause() {
		cancelAnimationFrame(this.frame);
		this.frame = 0;
		if (this.state === 'playing') this.set('paused');
	}

	toggle() {
		if (this.state === 'playing') this.pause();
		else this.play();
	}

	/** The answer to the call that waits. What follows is what the recorded session did next. */
	approve(): boolean {
		if (this.gateAt < 0) return false;
		const events = this.cast.events;
		let key = this.gateAt + 1;
		while (key < events.length && events[key].kind !== 'i') key++;
		this.clock = this.at[Math.min(key, events.length - 1)];
		this.answered = this.gateAt;
		this.gateAt = -1;
		this.onGate?.(null);
		this.set('playing');
		this.flush();
		this.last = performance.now();
		if (this.state === 'playing' && !this.frame) this.frame = requestAnimationFrame(this.tick);
		return true;
	}

	restart() {
		cancelAnimationFrame(this.frame);
		this.frame = 0;
		this.sink.reset();
		this.shown = 0;
		this.gateAt = -1;
		this.answered = -1;
		this.clock = 0;
		this.onGate?.(null);
		this.set('playing');
		this.flush();
		this.last = performance.now();
		if (this.state === 'playing') this.frame = requestAnimationFrame(this.tick);
	}

	/** To a moment, everything up to it applied at once, approvals included. */
	seek(to: number) {
		cancelAnimationFrame(this.frame);
		this.frame = 0;
		// A replay that was running, held at a call, or over, runs on from where it was put; one that
		// was paused by hand stays still.
		const resume = this.state !== 'paused';
		this.sink.reset();
		this.shown = 0;
		this.gateAt = -1;
		this.onGate?.(null);
		this.clock = Math.max(0, Math.min(to, this.duration));
		const events = this.cast.events;
		let batch = '';
		while (this.shown < events.length && this.at[this.shown] <= this.clock + 1e-6) {
			const event = events[this.shown++];
			if (event.kind === 'o') batch += event.data;
		}
		this.sink.writeNow(batch);
		// A call the jump has passed counts as answered; one ahead of it will ask.
		this.answered = -1;
		for (let i = 0; i < this.shown; i++) {
			const event = events[i];
			if (event.kind === 'm' && event.data.name === 'approval') this.answered = i;
		}
		this.onProgress?.(this.clock, this.duration);
		this.set(this.clock >= this.duration ? 'ended' : resume ? 'playing' : 'paused');
		if (this.state === 'playing') {
			this.last = performance.now();
			this.frame = requestAnimationFrame(this.tick);
		}
	}

	destroy() {
		cancelAnimationFrame(this.frame);
		this.frame = 0;
	}

	private set(state: ReplayState) {
		if (state === this.state) return;
		this.state = state;
		this.onChange?.(state);
	}

	private tick = (now: number) => {
		this.frame = 0;
		// A frame that was a long time coming, in a tab left in the background, is one frame.
		const step = Math.min(0.1, (now - this.last) / 1000) * this.speed;
		this.last = now;
		this.clock = Math.min(this.clock + step, this.duration);
		this.flush();
		this.onProgress?.(this.clock, this.duration);
		if (this.state === 'playing') this.frame = requestAnimationFrame(this.tick);
	};

	// Everything whose moment has come, in one write. A call that waits stops the clock here.
	private flush() {
		const events = this.cast.events;
		let batch = '';
		while (this.shown < events.length && this.at[this.shown] <= this.clock + 1e-6) {
			const event = events[this.shown];
			if (event.kind === 'm' && event.data.name === 'approval' && this.shown > this.answered) {
				this.gateAt = this.shown;
				if (batch) this.sink.write(batch);
				this.onGate?.(event.data.text ?? '');
				return this.set('waiting');
			}
			this.shown++;
			if (event.kind === 'o') {
				batch += event.data;
			} else if (event.kind === 'i') {
				if (event.data.length > 1) this.onKey?.(event.data);
			} else if (event.data.name === 'end') {
				if (batch) this.sink.write(batch);
				return this.set('ended');
			}
		}
		if (batch) this.sink.write(batch);
	}
}
