import { clearance, education, projects, roles, skills, summary } from '#lib/resume.js';
import { site } from '#lib/site.js';

export const prerender = true;

/**
 * The résumé as one plain-text file, in the words of the page and the PDF, for whatever would
 * rather read a file than a page: a parser, a model, or a person on a terminal. Each role and
 * its dates share a line, because an extractor that sorts what it finds by position is free to
 * reorder two things that sit on opposite sides of a page.
 */
const plain = (html: string) => html.replace(/<[^>]+>/g, '');
const host = (url: string) => url.replace('https://', '').replace('http://', '');

export function GET() {
	const lines = [
		site.name,
		`${site.location} Metro | ${site.email} | ${host(site.url)}`,
		`${clearance.replaceAll(' · ', ' | ')} | ${host(site.github)}`,
		'',
		'SUMMARY',
		summary,
		'',
		'EXPERIENCE',
		...roles.flatMap((entry) => [
			`${entry.role}, ${entry.org} | ${entry.when}`,
			...entry.bullets.map((bullet) => `- ${plain(bullet)}`),
			...(entry.stack ? [`Stack: ${entry.stack}`] : []),
			''
		]),
		'PROJECTS',
		...projects.flatMap((entry) => [
			`${entry.role} — ${entry.org} | ${[entry.stack, entry.when].filter(Boolean).join(' | ')}`,
			...entry.bullets.map((bullet) => `- ${plain(bullet)}`),
			''
		]),
		'EDUCATION & COURSEWORK',
		...education.flatMap((item) => [
			`${item.title} — ${item.detail}`,
			...(item.note ? [item.note] : []),
			''
		]),
		'SKILLS',
		...skills.map((skill) => `${skill.name}: ${plain(skill.items)}`)
	];

	return new Response(`${lines.join('\n')}\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
