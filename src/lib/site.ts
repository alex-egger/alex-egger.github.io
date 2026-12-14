/** The clearance line in two halves, so that each half is written once. */
const citizenship = 'U.S. citizen';
const clearanceEligible = 'eligible for a DoD security clearance';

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
	 * The clearance line in its two halves. The first is what every employer in the States asks
	 * before the story, without the half that only one industry does, so it stands in the hero; the
	 * last section of the home page says the second with it, in a sentence.
	 */
	citizenship,
	clearanceEligible,
	/** The whole line, said once so that it cannot disagree with itself. */
	clearance: `${citizenship}, ${clearanceEligible}`,
	/** The year the résumé starts, for a reader who wants to know how long this has been the work. */
	since: '2023',
	/** The day the words on the site last changed, which the sitemap reports as their lastmod. */
	updated: '2026-12-14'
} as const;

/*
 * The page-view counter. It is Umami, hosted: one request for each page viewed, and no cookie, so
 * nothing is kept in the browser and a visitor cannot be followed on to another site. The id is
 * this site's own at Umami and is not a secret, since every page that loads the counter carries it.
 * While it is empty nothing is loaded, nothing is counted, and the footer still says that the site
 * tracks nothing. The host is the one address the counter answers for, so a copy of the site
 * running somewhere else, on a laptop or a preview, is left out of the count.
 */
export const analytics = {
	script: 'https://cloud.umami.is/script.js',
	id: '',
	host: new URL(site.url).hostname
} as const;

/**
 * The picture a link preview shows for each page, and what is in it. One per page, since a preview
 * of the résumé should not be a picture of refinery's terminal. Each is a capture of that page's
 * first screen, 1200 by 630, kept under static/media.
 */
export const previews = {
	home: {
		image: `${site.url}/media/preview-home.jpg`,
		alt: 'The first screen of the site: the headline “I build agent harnesses. The model is the easy part.” beside a radar sweep.'
	},
	resume: {
		image: `${site.url}/media/preview-resume.jpg`,
		alt: 'The head of the résumé: Alexander Egger’s name, Kansas City Metro, and the line “U.S. Citizen · Eligible for DoD Security Clearance · Open to Remote or Relocation.”'
	},
	plansmart: {
		image: `${site.url}/media/preview-plansmart.jpg`,
		alt: 'The title “How PlanSmart worked” above an illustration of a building plan being read by a scan line.'
	},
	refinery: {
		image: `${site.url}/media/preview-refinery.jpg`,
		alt: 'The title “How refinery works” above the opening paragraph of the write-up.'
	}
} as const;
