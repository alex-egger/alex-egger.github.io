// The stages PlanSmart's analysis went through, in order, as the write-up's diagram gives them.

export type Stage = {
	/** The stage, as the diagram names it. */
	name: string;
	/** What happens there, as the diagram gives it: one entry per line. */
	note: string[];
	/** How many of the forty-nine analyses run, tier by tier; the bar beside each is that share. */
	tiers?: number[];
};

export const stages: Stage[] = [
	{
		name: 'Upload',
		note: ['a plan set']
	},
	{
		name: 'Context',
		note: ['per project']
	},
	{
		name: 'PDF map-reduce',
		note: ['per page:', 'tiled vision, cached']
	},
	{
		name: '49 analyses',
		note: ['tiered bands:'],
		tiers: [15, 44, 47, 49]
	},
	{
		name: 'Synthesis',
		note: ['merge + QA passes']
	},
	{
		name: 'Validators',
		note: ['annotate, never drop']
	},
	{
		name: 'Report',
		note: ['page references']
	}
];
