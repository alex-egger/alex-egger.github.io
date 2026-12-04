// What the home page says about refinery, in one place. The figures are counted in the repository
// as it stands: cargo test on Linux, wc over src, a grep for unsafe. Redo them when it moves on.
export const refinery = {
	repo: 'https://github.com/alex-egger/refinery',
	tui: 'https://github.com/alex-egger/refinery/blob/main/docs/TUI.md',
	// Counted on main at 1ec8c38.
	counted: 'December 2026',
	tools: 30,
	unsafe: 0,
	// 746 unit and 7 integration.
	tests: 753,
	// Thousands of lines, src/**/*.rs.
	lines: 87,

	// The three things worth knowing, in the résumé's words.
	claims: [
		'A streaming multi-turn loop with typed tool arguments, bounded turns, and rate-limit recovery that resumes from the last completed tool result.',
		'A fail-closed approval broker for shell commands, process-group kill and output caps, secret-path refusal, and turn, token and dollar budgets.',
		'Git-worktree-native swarms, dependency-aware task DAGs dispatched in path-disjoint waves, and a verified merge queue that fast-forwards only from a clean host.'
	]
} as const;
