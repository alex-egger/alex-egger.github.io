import { metadata as plansmart } from '../../content/plansmart.md';
import { metadata as refinery } from '../../content/refinery.md';
import type { Piece } from '#lib/piece.js';
import { site } from '#lib/site.js';

export const prerender = true;

const escape = (text: string) =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

// "December 3, 2026" as RFC 822, which RSS wants: "Thu, 03 Dec 2026 00:00:00 GMT".
const pubDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString();

export function GET() {
	const item = (path: string, piece: Piece) => `
		<item>
			<title>${escape(piece.title)}</title>
			<link>${site.url}${path}</link>
			<guid isPermaLink="true">${site.url}${path}</guid>
			<pubDate>${pubDate(piece.date)}</pubDate>
			<dc:creator>${escape(site.name)}</dc:creator>
			<description>${escape(piece.description)}</description>
		</item>`;
	// Newest first, which is the order a reader expects a feed to be in.
	const pieces: [string, Piece][] = [
		['/refinery/', refinery],
		['/plansmart/', plansmart]
	];
	const items = pieces.map(([path, piece]) => item(path, piece)).join('');
	// The feed changed when its newest item did, so a reader can tell a stale feed from a quiet one.
	const latest = pubDate(pieces[0][1].date);

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
	<channel>
		<title>${escape(site.name)} · writing</title>
		<link>${site.url}/</link>
		<description>${escape(site.description)}</description>
		<language>en-us</language>
		<lastBuildDate>${latest}</lastBuildDate>
		<atom:link rel="self" type="application/rss+xml" href="${site.url}/rss.xml" />${items}
	</channel>
</rss>
`;
	return new Response(xml, {
		headers: { 'content-type': 'application/xml; charset=utf-8' }
	});
}
