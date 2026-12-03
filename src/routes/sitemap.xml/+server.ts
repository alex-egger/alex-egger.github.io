import { notes } from '#lib/notes.js';
import { site } from '#lib/site.js';

export const prerender = true;

export function GET() {
	const paths = [
		'/',
		'/resume/',
		'/plansmart/',
		'/notes/',
		...notes.map((note) => `/notes/${note.slug}/`)
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `\t<url><loc>${site.url}${path}</loc></url>`).join('\n')}
</urlset>
`;
	return new Response(xml, {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
}
