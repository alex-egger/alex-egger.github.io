import { metadata as plansmart } from '../../content/plansmart.md';
import { metadata as refinery } from '../../content/refinery.md';
import { refinery as figures, unsafeBlocks } from '#lib/refinery.js';
import { site } from '#lib/site.js';

export const prerender = true;

/**
 * A short index for the models that read this site, in the shape llms.txt has settled into: a
 * name, a sentence on what the site is, and the few pages worth reading first. It is a
 * convention rather than a standard, so nothing depends on it. The pages it names are the ones
 * the sitemap lists; the plain-text résumé is the one thing here that exists only for a reader
 * that is not a browser. The code comes before the writing because it is the part that can be
 * checked: a claim on a page is a sentence, the same claim in a repository is a file.
 */
export function GET() {
	const lines = [
		`# ${site.name}`,
		'',
		`> ${site.description}`,
		'',
		'## Read first',
		'',
		`- [Résumé](${site.url}/resume/) — the work history, the projects and the skills.`,
		`- [Résumé, plain text](${site.url}/resume.txt) — the same words as one file, for a reader that would rather not parse a page.`,
		`- [Résumé, PDF](${site.url}/alexander-egger-resume.pdf) — the one-page PDF.`,
		'',
		'## Code',
		'',
		`- [GitHub](${site.github}) — every repository, and the work in them.`,
		`- [refinery](${site.refinery}) — an open-source coding-agent harness in Rust that runs in a terminal on your own machine: ${figures.tools} native tools, ${figures.tests.toLocaleString('en-US')} tests, ${unsafeBlocks(figures.unsafe)}.`,
		`- [refinery's benchmarks](${site.refinery}/blob/main/docs/BENCHMARKS.md) — the measured start time, peak memory and binary size.`,
		`- [refinery's known gaps](${site.refinery}#known-gaps) — what is still broken, published with the project.`,
		`- [lembas](${site.lembas}) — small, dense Model Context Protocol servers in Rust: typed answers with a byte ceiling, nine tools over /proc and /sys, and no write path. MIT.`,
		`- [lembas's known gaps](${site.lembas}#known-gaps) — what the other crates are still missing.`,
		`- [istari](${site.istari}) — local-first ReAct agents on llama.cpp, with a benchmark that measures the machine they run on: six models measured, 212 tests, and a builder that works in a git worktree of its own.`,
		`- [istari's measurements](${site.istari}/tree/main/bench-results) — the raw cells behind the ranking, one file per model.`,
		'',
		'## Work',
		'',
		`- [How PlanSmart worked](${site.url}/plansmart/) — ${plansmart.description}`,
		`- [How refinery works](${site.url}/refinery/) — ${refinery.description}`,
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
