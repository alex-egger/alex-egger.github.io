// The trace scene: agents at work. A row per agent on one time axis, bars growing as each
// step runs, the orchestrator's plan fanning out to the agents it started, asks that wait
// for a typed answer, and the strip of squares that lights as steps finish. It is the
// reel's picture of what a harness does when several agents run at once: a fan-out of
// subagents, each in its own worktree, and a tool that asks before it runs.
//
// The cue is data, and the scene draws only what it is told:
//
//     {
//       "seconds": 4,                        the clip's length (96 frames at 24)
//       "caption": "the trace",              the caption in square brackets, top left
//       "chain": ["sense", "plan", ...],     the chain header's steps, in order
//       "phases": { "sense": 0, ... },       when each chain step lights
//       "agents": [
//         { "name": "orch",                  the first agent is the orchestrator
//           "steps": [
//             { "kind": "run",  "label": "read", "from": 0, "to": 0.5 },
//             { "kind": "ask",  "label": "ask: run tests?", "from": 1.7, "to": 2.3,
//               "answer": "y", "answerAt": 2.1 },
//             { "kind": "tick", "label": "done", "from": 3.8, "to": 3.8 }
//           ] }
//       ]
//     }
//
// A bar runs from `from` to `to`; a tick is a moment, so its from and to are equal. The
// counts in the foot readout, the connectors and the strip are all derived here, never
// typed into the cue. A malformed value is thrown naming it and its key; a step that
// starts before the one it depends on is an error; the page stops the render when two
// labels would touch or one would run past the content box, because that check needs the
// real font and lives in scene.page.js.
//
//   npm run film -- part trace film/cues/trace/fan-out.json --still 1.9 /tmp/trace-1.9.png

export const name = 'trace';
export const mode = 'frames';

class CueError extends Error {}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string';
// Times are compared with a small slack, so 0.9 written as 0.9 never reads as 0.8999.
const EPS = 1e-9;

const TOP_KEYS = ['seconds', 'caption', 'chain', 'phases', 'agents'];
const AGENT_KEYS = ['name', 'steps'];
const STEP_KEYS = ['kind', 'label', 'from', 'to', 'answer', 'answerAt'];
const KINDS = ['run', 'ask', 'tick'];

function named(keys) {
	return keys.map((k) => `"${k}"`).join(', ');
}

function checkKeys(where, obj, allowed) {
	const extra = Object.keys(obj).filter((k) => !allowed.includes(k));
	if (extra.length) {
		return new CueError(
			`${where}: unknown key${extra.length > 1 ? 's' : ''} ${named(extra)}; allowed keys are ${named(allowed)}`
		);
	}
	return null;
}

export function parse(scenario, ctx) {
	const cue = ctx.cue ?? '(cue)';
	const bad = (msg) => new CueError(`${cue}: ${msg}`);

	if (typeof scenario !== 'object' || scenario === null || Array.isArray(scenario)) {
		throw bad('expected a JSON object with "seconds", "caption", "chain", "phases" and "agents"');
	}
	const keyErr = checkKeys(cue, scenario, TOP_KEYS);
	if (keyErr) throw keyErr;
	const { seconds, caption, chain, phases, agents: agentsSrc } = scenario;

	if (!isNum(seconds) || seconds <= 0) {
		throw bad(`"seconds" must be a positive number of seconds, got ${JSON.stringify(seconds)}`);
	}
	if (!isStr(caption) || !caption) {
		throw bad(`"caption" must be a non-empty string, got ${JSON.stringify(caption)}`);
	}
	if (!Array.isArray(chain) || !chain.every(isStr) || chain.some((c) => !c)) {
		throw bad('"chain" must be a non-empty array of non-empty strings');
	}
	const dup = chain.find((c, i) => chain.indexOf(c) !== i);
	if (dup) throw bad(`"chain" repeats ${JSON.stringify(dup)}`);
	if (typeof phases !== 'object' || phases === null || Array.isArray(phases)) {
		throw bad('"phases" must be an object naming the time each chain step lights');
	}
	const stray = Object.keys(phases).filter((k) => !chain.includes(k));
	if (stray.length) {
		throw bad(
			`"phases" has unknown key${stray.length > 1 ? 's' : ''} ${named(stray)}; the chain is ${named(chain)}`
		);
	}
	const missing = chain.filter((k) => phases[k] === undefined);
	if (missing.length) throw bad(`"phases" is missing ${named(missing)}`);
	const at = chain.map((k) => {
		const v = phases[k];
		if (!isNum(v) || v < 0 || v > seconds) {
			throw bad(
				`"phases.${k}" must be a number between 0 and "seconds" (${seconds}), got ${JSON.stringify(v)}`
			);
		}
		return v;
	});
	for (let i = 1; i < at.length; i++) {
		if (at[i] < at[i - 1]) {
			throw bad(`"phases.${chain[i]}" (${at[i]}s) lights before "${chain[i - 1]}" (${at[i - 1]}s)`);
		}
	}

	if (!Array.isArray(agentsSrc) || agentsSrc.length === 0) {
		throw bad('"agents" must be a non-empty array');
	}

	const agents = agentsSrc.map((a, ai) => {
		const where = `agent ${ai}`;
		if (typeof a !== 'object' || a === null || Array.isArray(a)) {
			throw bad(`${where}: expected an object with "name" and "steps", got ${JSON.stringify(a)}`);
		}
		const aErr = checkKeys(where, a, AGENT_KEYS);
		if (aErr) throw aErr;
		if (!isStr(a.name) || !a.name) {
			throw bad(`${where}: "name" must be a non-empty string, got ${JSON.stringify(a.name)}`);
		}
		const lane = `${where} (${a.name})`;
		if (!Array.isArray(a.steps) || a.steps.length === 0) {
			throw bad(`${lane}: "steps" must be a non-empty array`);
		}

		const steps = a.steps.map((s, si) => {
			const here = `${lane}, step ${si}`;
			if (typeof s !== 'object' || s === null || Array.isArray(s)) {
				throw bad(`${here}: expected an object, got ${JSON.stringify(s)}`);
			}
			const sErr = checkKeys(here, s, STEP_KEYS);
			if (sErr) throw sErr;
			const { kind, label, from, to } = s;
			if (!KINDS.includes(kind)) {
				throw bad(`${here}: "kind" must be one of ${named(KINDS)}, got ${JSON.stringify(kind)}`);
			}
			if (!isStr(label) || !label) {
				throw bad(`${here}: "label" must be a non-empty string, got ${JSON.stringify(label)}`);
			}
			if (!isNum(from) || from < 0) {
				throw bad(
					`${here}: "from" must be a number of seconds from 0, got ${JSON.stringify(from)}`
				);
			}
			if (!isNum(to) || to < from) {
				throw bad(
					`${here}: "to" must be a number of seconds at or after "from" (${from}), got ${JSON.stringify(to)}`
				);
			}
			if (kind === 'tick' && to !== from) {
				throw bad(
					`${here}: a "tick" is a moment, its "from" and "to" must be equal, got ${from} to ${to}`
				);
			}
			if (to > seconds) {
				throw bad(`${here}: "to" (${to}s) runs past the end of the clip (${seconds}s)`);
			}
			let answer = null;
			let answerAt = null;
			if (kind === 'ask') {
				if (s.answer !== 'y' && s.answer !== 'n') {
					throw bad(`${here}: "answer" must be "y" or "n", got ${JSON.stringify(s.answer)}`);
				}
				if (!isNum(s.answerAt)) {
					throw bad(
						`${here}: "answerAt" must be a number of seconds, got ${JSON.stringify(s.answerAt)}`
					);
				}
				if (s.answerAt < from || s.answerAt > to) {
					throw bad(
						`${here}: "answerAt" (${s.answerAt}s) must lie between "from" (${from}s) and "to" (${to}s)`
					);
				}
				answer = s.answer;
				answerAt = s.answerAt;
			} else {
				const strays = ['answer', 'answerAt'].filter((k) => s[k] !== undefined);
				if (strays.length) {
					throw bad(`${here}: only an "ask" carries ${named(strays)}`);
				}
			}
			return { kind, label, from, to, answer, answerAt };
		});

		// A lane is a chain of dependencies: each step waits for the one before it.
		for (let i = 1; i < steps.length; i++) {
			if (steps[i].from < steps[i - 1].to - EPS) {
				throw bad(
					`${lane}: a step that starts before the one it depends on: "${steps[i].label}" ` +
						`starts at ${steps[i].from}s, before "${steps[i - 1].label}" ends at ${steps[i - 1].to}s`
				);
			}
		}
		return { name: a.name, steps };
	});

	// The fan-out: the first agent is the orchestrator, and its step that ends as the
	// other agents begin is the one the connectors leave. An agent may not begin before
	// that step is done.
	const notes = [];
	let fanOut = null;
	if (agents.length < 2) {
		notes.push('one agent only, so there is no fan-out to draw');
	} else {
		const firsts = agents.slice(1).map((a) => a.steps[0]);
		const earliest = Math.min(...firsts.map((s) => s.from));
		let src = null;
		for (const s of agents[0].steps) {
			if (s.to <= earliest + EPS && (src === null || s.to > src.to)) src = s;
		}
		if (src === null) {
			// The other agents begin before the orchestrator has finished anything:
			// whoever starts first starts before the step it depends on, the one
			// still running on the orchestrator's lane.
			const under = agents[0].steps.find((s) => s.from <= earliest && s.to > earliest + EPS);
			const bi = agents.findIndex((a, i) => i > 0 && a.steps[0].from === earliest);
			throw bad(
				`agent ${bi} (${agents[bi].name}): a step that starts before the one it depends on: ` +
					`"${agents[bi].steps[0].label}" starts at ${earliest}s, before "${under.label}" ` +
					`on "${agents[0].name}" ends at ${under.to}s`
			);
		} else {
			firsts.forEach((b, bi) => {
				if (b.from < src.to - EPS) {
					throw bad(
						`agent ${bi + 1} (${agents[bi + 1].name}): a step that starts before the one it depends on: ` +
							`"${b.label}" starts at ${b.from}s, before "${src.label}" ends at ${src.to}s`
					);
				}
			});
			fanOut = {
				agent: 0,
				step: agents[0].steps.indexOf(src),
				targets: agents.map((unused, i) => i).slice(1)
			};
		}
	}

	// The foot readout's final figures, counted from the cue, never typed into it.
	const count = (fn) => agents.reduce((n, a) => n + a.steps.filter(fn).length, 0);
	const counts = {
		agents: agents.length,
		steps: count((s) => s.kind === 'run'),
		asks: count((s) => s.kind === 'ask'),
		denied: count((s) => s.kind === 'ask' && s.answer === 'n')
	};

	return { cue, seconds, caption, chain, phases: at, agents, counts, fanOut, notes };
}

// Every frame of a trace carries the trace, so there is nothing to skip.
export function frames() {
	return null;
}
