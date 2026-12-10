import { metadata as plansmart } from '../../content/plansmart.md';
import { site } from '#lib/site.js';

export const prerender = true;

/**
 * A short index for the models that read this site, in the shape llms.txt has settled into: a
 * name, a sentence on what the site is, and the few pages worth reading first. It is a
 * convention rather than a standard, so nothing depends on it. The pages it names are the ones
 * the sitemap lists; the plain-text résumé is the one thing here that exists only for a reader
 * that is not a browser.
 */
export function GET() {
	const lines = [
		`# ${site.name}`,
		'',
		`> ${site.description}`,
		'',
		'## Read first',
		'',
		`- [Résumé](${site.url}/resume/) — the work history, the education and the skills.`,
		`- [Résumé, plain text](${site.url}/resume.txt) — the same words as one file, for a reader that would rather not parse a page.`,
		`- [Résumé, PDF](${site.url}/alexander-egger-resume.pdf) — the one-page PDF.`,
		'',
		'## Work',
		'',
		`- [How PlanSmart worked](${site.url}/plansmart/) — ${plansmart.description}`,
		`- [refinery](${site.refinery}) — an open-source coding-agent harness in Rust that runs in a terminal on your own machine.`,
		'',
		'## Contact',
		'',
		`- Email: ${site.email}`,
		`- GitHub: ${site.github}`
	];

	return new Response(`${lines.join('\n')}\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
