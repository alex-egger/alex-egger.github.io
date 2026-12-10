/** What a piece of writing on this site has: the PlanSmart and refinery write-ups, and whatever follows them. */
export type Piece = {
	title: string;
	description: string;
	/** ISO date, `YYYY-MM-DD`. */
	date: string;
};

/** "December 2, 2026" from "2026-12-02", read as a date and not as a local midnight. */
export function formatDate(iso: string): string {
	return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(iso)
	);
}
