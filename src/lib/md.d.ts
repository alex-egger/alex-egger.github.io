// Markdown files compiled by mdsvex. Each one exports the page as a component and,
// from a module script, its metadata.
declare module '*.md' {
	import type { Component } from 'svelte';
	import type { Piece } from '#lib/notes.js';

	export const metadata: Piece;
	const content: Component;
	export default content;
}
