import type { Component } from 'svelte';

/** What every piece of writing has: a note, or the PlanSmart write-up. */
export type Piece = {
	title: string;
	description: string;
	/** ISO date, `YYYY-MM-DD`. */
	date: string;
};

export type Note = Piece & { slug: string };

type NoteModule = { default: Component; metadata: Piece };

const modules = import.meta.glob<NoteModule>('../content/notes/*.md', { eager: true });

const slugOf = (path: string) =>
	path
		.slice(path.lastIndexOf('/') + 1)
		.replace(/\.md$/, '')
		.replace(/^\d{4}-\d{2}-\d{2}-/, '');

const bySlug = new Map(
	Object.entries(modules).map(([path, mod]) => [slugOf(path), mod] as const)
);

/** Every note, newest first. */
export const notes: Note[] = [...bySlug]
	.map(([slug, mod]) => ({ slug, ...mod.metadata }))
	.sort((a, b) => b.date.localeCompare(a.date));

/** The page of one note, as a component. */
export function noteBody(slug: string): Component | undefined {
	return bySlug.get(slug)?.default;
}

export function formatDate(iso: string): string {
	return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(iso)
	);
}
