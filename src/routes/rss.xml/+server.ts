import Writeup, { metadata as plansmart } from '../../content/plansmart.md';
import { notes, type Piece } from '#lib/notes.js';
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
			<description>${escape(piece.description)}</description>
		</item>`;
	const items = [
		...notes.map((note) => item(`/notes/${note.slug}/`, note)),
		item('/plansmart/', plansmart)
	].join('');

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>${escape(site.name)} · writing</title>
		<link>${site.url}/notes/</link>
		<description>${escape(site.description)}</description>
		<language>en-us</language>
		<atom:link rel="self" type="application/rss+xml" href="${site.url}/rss.xml" />${items}
	</channel>
</rss>
`;
	return new Response(xml, {
		headers: { 'content-type': 'application/rss+xml; charset=utf-8' }
	});
}
