import { error } from '@sveltejs/kit';
import { noteBody, notes } from '#lib/notes.js';
import type { EntryGenerator, PageLoad } from './$types';

// Every note becomes a page at build time.
export const entries: EntryGenerator = () => notes.map(({ slug }) => ({ slug }));

export const load: PageLoad = ({ params }) => {
	const note = notes.find((candidate) => candidate.slug === params.slug);
	const content = noteBody(params.slug);
	if (!note || !content) error(404, 'No such note');
	return { note, content };
};
