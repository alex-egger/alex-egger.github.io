import { metadata as plansmart } from '../../content/plansmart.md';
import { metadata as refinery } from '../../content/refinery.md';
import { site } from '#lib/site.js';

export const prerender = true;

export function GET() {
	// The pages that are not pieces of writing change whenever the words on the site do; the
	// write-ups carry a date of their own, which is the day they went up.
	const entries: [string, string][] = [
		['/', site.updated],
		['/resume/', site.updated],
		['/resume.txt', site.updated],
		['/alexander-egger-resume.pdf', site.updated],
		['/plansmart/', plansmart.date],
		['/refinery/', refinery.date]
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
	.map(
		([path, lastmod]) => `\t<url><loc>${site.url}${path}</loc><lastmod>${lastmod}</lastmod></url>`
	)
	.join('\n')}
</urlset>
`;
	return new Response(xml, {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
}
