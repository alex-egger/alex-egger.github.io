export const site = {
	name: 'Alexander Egger',
	title: 'Alexander Egger · AI/agent engineer',
	description:
		'Alexander Egger is an AI and agent engineer in Kansas City. He was the founding engineer of PlanSmart, a plan-review platform, and writes refinery, an open-source coding-agent harness in Rust.',
	url: 'https://alex-egger.github.io',
	email: 'alexegger117@pm.me',
	github: 'https://github.com/alex-egger',
	refinery: 'https://github.com/alex-egger/refinery',
	lembas: 'https://github.com/alex-egger/lembas-mcp',
	istari: 'https://github.com/alex-egger/istari',
	location: 'Kansas City',
	/*
	 * The first half of the clearance line on its own: what every employer in the States asks
	 * before the story, without the half that only one industry does.
	 */
	citizenship: 'U.S. citizen',
	/** The whole line, for the facts at the foot of the page. Said once, so it cannot disagree with itself. */
	clearance: 'U.S. citizen, eligible for a DoD security clearance',
	/** The year the résumé starts, for a reader who wants to know how long this has been the work. */
	since: '2023',
	/** The day the words on the site last changed, which the sitemap reports as their lastmod. */
	updated: '2026-12-12'
} as const;
