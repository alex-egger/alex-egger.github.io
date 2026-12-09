// What the home page says about refinery, in one place. The figures are the project's own, read
// from its README rather than counted here, so that the page and the repository cannot drift
// apart: seventy-six native tools, 144k lines, 1,172 tests, no unsafe, 5 ms to start, and a
// 59 MB release binary. What refinery can do is in its README, not here.
export const refinery = {
	repo: 'https://github.com/alex-egger/refinery',
	counted: 'December 2026',
	// "seventy-six workspace-sandboxed native tools".
	tools: 76,
	// "no unsafe", across the four crates.
	unsafe: 0,
	// "1,172 tests".
	tests: 1172,
	// "Edition 2024, on tokio, 144k lines".
	lines: 144,
	// "5 ms to start", and "the release binary is 59 MB".
	start: '5 ms',
	size: '59 MB'
} as const;

/** The count of `unsafe` blocks as it reads in a sentence: "no unsafe", or "3 unsafe blocks". */
export function unsafeBlocks(count: number): string {
	if (count === 0) return 'no unsafe';
	return `${count} unsafe block${count === 1 ? '' : 's'}`;
}
