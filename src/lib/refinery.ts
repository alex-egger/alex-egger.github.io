// What the home page says about refinery, in one place. The figures are counted in the repository
// as it stands: cargo test on Linux, wc over src, a grep for unsafe. Redo them when it moves on.
// What refinery can do is in its README, not here.
export const refinery = {
	repo: 'https://github.com/alex-egger/refinery',
	// Counted at 0d5811e: skills, the SQLite memory, and the eleven specialists are in the tree.
	counted: 'December 2026',
	tools: 37,
	unsafe: 0,
	// 800 unit and 7 integration.
	tests: 807,
	// Thousands of lines, src/**/*.rs.
	lines: 96,
	// Cold start, and the size of the release binary.
	start: '6 ms',
	size: '13 MB'
} as const;

/** The count of `unsafe` blocks as it reads in a sentence: "no unsafe", or "3 unsafe blocks". */
export function unsafeBlocks(count: number): string {
	if (count === 0) return 'no unsafe';
	return `${count} unsafe block${count === 1 ? '' : 's'}`;
}
