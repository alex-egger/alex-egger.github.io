/** One row of the command palette. */
export type Command = {
	label: string;
	/** Where it goes, shown at the end of the row. */
	hint?: string;
	/** Leaves the site, so it opens in a new tab. */
	out?: boolean;
	run: () => void;
};
