import { site } from './site.js';
import type { Piece } from './piece.js';

/**
 * The repository, described as code rather than as a link. A search that asks what Alexander
 * Egger has written is given the repository itself, which is the proof the site would otherwise
 * only assert. The numbers are not repeated here: they are in the résumé and the write-up.
 */
export const refineryCode = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareSourceCode',
	name: 'refinery',
	url: site.refinery,
	codeRepository: site.refinery,
	description:
		'An open-source coding-agent harness in Rust that runs in a terminal on your own machine.',
	programmingLanguage: 'Rust',
	author: { '@type': 'Person', name: site.name, url: site.url }
};

/** The MCP servers, described the same way. */
export const lembasCode = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareSourceCode',
	name: 'lembas',
	url: site.lembas,
	codeRepository: site.lembas,
	description:
		'Small, dense Model Context Protocol servers in Rust: typed answers, few bytes, nothing but the machine.',
	programmingLanguage: 'Rust',
	license: 'https://opensource.org/licenses/MIT',
	author: { '@type': 'Person', name: site.name, url: site.url }
};

/** The agents: the benchmark, the agent that runs on what it measured, and the builder. */
export const istariCode = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareSourceCode',
	name: 'istari',
	url: site.istari,
	codeRepository: site.istari,
	description:
		'Local-first ReAct agents on llama.cpp, with a benchmark that measures the machine they run on.',
	programmingLanguage: 'Python',
	author: { '@type': 'Person', name: site.name, url: site.url }
};

/**
 * A piece of writing, dated and signed, so that a reader who was not here when it went up can
 * say how old it is and whose it is. Nothing on the page carried either until now.
 */
export function article(piece: Piece, path: string) {
	return {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: piece.title,
		description: piece.description,
		datePublished: piece.date,
		dateModified: piece.date,
		url: site.url + path,
		mainEntityOfPage: site.url + path,
		author: { '@type': 'Person', name: site.name, url: site.url },
		publisher: { '@type': 'Person', name: site.name, url: site.url }
	};
}

/** The résumé page, as the profile page it is: one page about one person. */
export const profile = {
	'@context': 'https://schema.org',
	'@type': 'ProfilePage',
	url: site.url + '/resume/',
	name: `Résumé · ${site.name}`,
	mainEntity: {
		'@type': 'Person',
		name: site.name,
		url: site.url,
		email: `mailto:${site.email}`,
		jobTitle: 'AI / agent engineer'
	}
};
