<script module>
	export const metadata = {
		title: 'How refinery works',
		description:
			"refinery is a coding agent that runs in your terminal, on your own machine. This page covers what it's for, which parts were harder than they looked, what a measurement got wrong, and what is still broken.",
		date: '2026-12-10'
	};
</script>

<script>
	// The picture in "What it is for", drawn on the machine it describes.
	import Denoise from '#lib/components/figures/Denoise.svelte';
</script>

_refinery is a coding agent that runs in your terminal, on your own machine. The
[code is public](https://github.com/alex-egger/refinery), so this isn't a tour of it. It's the part
the code doesn't say: what it's for, which parts were harder than they looked, what a measurement
got wrong, and what is still broken._

## What it is for

Most agents in this category come down to a loop, a set of tools, and a terminal. The loop is the
easy part. What I wanted was an agent whose work can be checked rather than believed. Every tool
waits for your answer. A run stops when it hits its budget. A swarm's work lands only after the
tests pass.

And I wanted it to work with no API key at all. Without one, refinery puts a small model on your
CPU and carries on. It lists, reads, writes and patches files, runs a shell command, and draws a
picture. Nothing leaves the machine. The model is small, and the README says what that costs. It
loses the thread on anything that needs arithmetic or counting. The first answer of a session
waits a few seconds while the prompt is read. A long session gets slower as its prompt grows.

<Denoise
	src="/media/refinery-lighthouse.webp"
	alt="A lighthouse with its lamp lit, painted in soft brush strokes against a dusk sky of grey, pink and orange cloud."
	caption="A lighthouse at dusk, asked of refinery with no API key anywhere: the model on the machine called the tool, SD-Turbo drew it on a laptop's CPU, and nothing left the machine. The caption was the model's own."
	again="Draw it again, from noise"
/>

## Why it was hard

**The approval gate has a blind spot, and it's written down.** Every tool a session calls asks
first: a read, a write, a build, a subagent. A subagent's own calls don't. They run under the
launch you approved when you delegated it, inside its worktree and its tool policy. That is a real
gap, and it's published rather than papered over.

**Context is a budget.** Reads come back with `line#hash` anchors, and a patch is checked against
them. Stale tool output is tombstoned, and history is compacted.

**A swarm's work has to be merged.** Fanning work out is easy. Landing it is the hard part.
Dependency-ready, path-disjoint waves run in separate git worktrees, and finished branches merge
into a staging worktree. The merge is verified with fmt, check and test, bisected when it fails,
and fast-forwarded only from a clean host.

**A report can be checked by a program.** `/sources check` reads a report's citations and
quotations with no model in the loop. Every `[S#]` has to be a stored source. Every quotation has
to be in a source cited where it stands. The exit code says whether the report holds.

## What a measurement got wrong

Local swarm concurrency buys about 1.8x on this hardware, not 4x. The earlier 4x was prompt-cache
reuse across identical prompts, not parallelism. The same document says why a core-count heuristic
overshoots by three to six times.

The correction mattered, and it's part of why the eval layer refuses speed claims. "It got faster"
is the easiest claim to make in this field and the easiest to get wrong. Loop Lab runs immutable
fixtures in throwaway repositories, holds out a test the agent is never shown, and compares
against a named baseline in an append-only ledger that survives `cargo clean`. Two runs of the
same configuration are rejected outright, because there is no delta to attribute. A pass that
comes back `inconclusive` means no harm was shown, not that anything improved.

## What is still broken

The gaps are [published with the project](https://github.com/alex-egger/refinery#known-gaps), and they are not small ones.

- The approval gate covers the session you're talking to and nothing under it.
- The dollar budget is skipped when the provider reports no cost, so it fails open rather than
  closed.
- Subagent prompts and the HTTP client have no timeout.
- The merge queue verifies by running the workspace's own `cargo test`, so it can't verify a
  repository that isn't Cargo, and scope checks are off by default.
- A picture's price is on its result line, but not in the session's spend.
- A saved note is the model's word for it. Nothing checks a note before it goes in front of a
  later prompt, beyond a warning that it may be stale.
- `sanctions_check` answers match, possible match or no match against the lists it names, and
  never "cleared". So it can't clear anyone. It can only tell you what those lists say.

## By the numbers

Four crates, each depending only on the ones below it, with no `unsafe` in any of them. That's
157k lines of Rust on tokio, [76 native tools](https://github.com/alex-egger/refinery/blob/main/src/catalog.rs), and 1,366
tests. CI runs the gate on Linux, macOS and Windows.

It starts in about five milliseconds and peaks at 13.2 MiB,
[both measured](https://github.com/alex-egger/refinery/blob/main/docs/BENCHMARKS.md). The release binary is 59 MB. The model on the machine
writes at 44 to 59 tokens a second, and SD-Turbo draws a 512-pixel picture in about thirteen
seconds. The only C in the build is `ring` and the copy of SQLite that comes with sqlx.

## How it was built

I started refinery in mid-September, after iterating on prototypes since July, and kept the
repository private until it was usable. That is why the history is short. The first commit is
the code arriving, and everything after it is the work since I opened it up. The account is new
for the same reason.

It was built with AI assistance, and I still write code in it by hand, less and less of it as the
models get better. Pure vibe coding costs problem-solving capacity and coding ability. [A randomized
trial of developers learning a new library](https://arxiv.org/abs/2601.20245) found that AI use
impaired their conceptual understanding, code reading and debugging, and that the ones who
delegated the whole task gained some speed and lost the learning. I would rather keep my
skills and judgement sharp.

What I do is the part around the model: which tools exist, what each one is allowed to do, what a
program has to check instead of a model's word, and what happens when a run goes wrong. The design
decisions are in
[docs/ARCHITECTURE.md](https://github.com/alex-egger/refinery/blob/main/docs/ARCHITECTURE.md),
the measurements are in
[docs/BENCHMARKS.md](https://github.com/alex-egger/refinery/blob/main/docs/BENCHMARKS.md), and
the list of what still fails open is above.
