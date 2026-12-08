// The stages PlanSmart's analysis went through, in order. The write-up draws them as a diagram
// and the home page as a strip: the same seven stages, the strip in fewer words.

export type Stage = {
	/** The stage, as the diagram names it. */
	name: string;
	/** What happens there, as the diagram gives it: one entry per line. */
	note: string[];
	/** The same stage as the home page's strip gives it. */
	brief: { name: string; note: string };
	/** How many of the forty-nine analyses run, tier by tier; the bar beside each is that share. */
	tiers?: number[];
};

export const stages: Stage[] = [
	{
		name: 'Upload',
		note: ['a plan set'],
		brief: { name: 'Upload', note: 'a plan set' }
	},
	{
		name: 'Context',
		note: ['per project'],
		brief: { name: 'Context', note: 'per project' }
	},
	{
		name: 'PDF map-reduce',
		note: ['per page:', 'tiled vision, cached'],
		brief: { name: 'PDF map-reduce', note: 'per page' }
	},
	{
		name: '49 expert analyses',
		note: ['tiered bands:'],
		brief: { name: '49 analyses', note: 'tiered experts' },
		tiers: [15, 44, 47, 49]
	},
	{
		name: 'Synthesis',
		note: ['merge + QA passes'],
		brief: { name: 'Synthesis', note: 'merge and QA' }
	},
	{
		name: 'Validators',
		note: ['annotate, never drop'],
		brief: { name: 'Validators', note: 'nothing dropped' }
	},
	{
		name: 'Report',
		note: ['page references'],
		brief: { name: 'Report', note: 'every finding on its page' }
	}
];
