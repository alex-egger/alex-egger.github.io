// Markdown files compiled by mdsvex. Each one exports the page as a component and,
// from a module script, its metadata.
declare module '*.md' {
	import type { Component } from 'svelte';

	export const metadata: {
		title: string;
		description: string;
		/** ISO date, `YYYY-MM-DD`. */
		date: string;
	};
	const content: Component;
	export default content;
}
