import { site } from '#lib/site.js';

export const prerender = true;

/*
 * Written here rather than kept as a file under static/, so that the sitemap's address is the one
 * in site.ts: when the site moves to an address of its own, this moves with it.
 */
export function GET() {
	const body = `User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap.xml
`;
	return new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
