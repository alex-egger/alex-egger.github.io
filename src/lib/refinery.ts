// What the home page says about refinery, in one place. The figures are counted in the repository
// on the date below rather than read from its README, so they are true as of that date and are
// meant to be recounted: the tools the root registry mounts (`refinery bench`, mount row), every
// `.rs` file under `src/`, `crates/` and `tests/`, the tests `cargo test --workspace -- --list`
// reports, and the `unsafe` blocks in all of it. What refinery can do is in its README, not here.
export const refinery = {
	repo: 'https://github.com/alex-egger/refinery',
	counted: '10 December 2026',
	// The mount row of `refinery bench`: "mount 76 tools".
	tools: 76,
	// No `unsafe` block in any crate.
	unsafe: 0,
	// `cargo test --workspace --locked -- --list`, counted.
	tests: 1366,
	// Every `.rs` file under src/, crates/ and tests/: 157,349 lines.
	lines: 157,
	// docs/BENCHMARKS.md: 4.99 ms median of 30 warm starts, 13.2 MiB at peak, a 58.8 MB binary.
	start: '5 ms',
	memory: '14 MB',
	size: '59 MB'
} as const;

/** The count of `unsafe` blocks as it reads in a sentence: "no unsafe", or "3 unsafe blocks". */
export function unsafeBlocks(count: number): string {
	if (count === 0) return 'no unsafe';
	return `${count} unsafe block${count === 1 ? '' : 's'}`;
}
