import type { Command } from './types.js';

/**
 * How well a label answers a query: every letter of the query has to be there, in order, and
 * letters that sit next to each other in the label are worth more than letters that are far
 * apart. A label that does not hold the query at all scores nothing.
 */
export function score(text: string, needle: string): number {
	const hay = text.toLowerCase();
	let at = -1;
	let previous = -2;
	let total = 0;
	for (const letter of needle) {
		at = hay.indexOf(letter, at + 1);
		if (at < 0) return -1;
		total += 1 + (at === previous + 1 ? 3 : 0);
		previous = at;
	}
	return total;
}

/** The commands that answer the query, best first; the whole list, in its own order, for no query. */
export function search(commands: Command[], query: string): Command[] {
	const needle = query.trim().toLowerCase();
	if (!needle) return commands;
	return commands
		.map((command) => ({ command, rank: score(command.label, needle) }))
		.filter((item) => item.rank > 0)
		.sort((a, b) => b.rank - a.rank)
		.map((item) => item.command);
}
