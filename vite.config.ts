import { mdsvex } from 'mdsvex';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// Markdown files compile to Svelte components, so they can be imported like one.
		// smart_punctuation curls the quotes in prose; code and URLs stay as written.
		mdsvex({ extensions: ['.md'], smart_punctuation: true }),
		tailwindcss(),
		sveltekit({
			extensions: ['.svelte', '.md'],
			// The site lives at the domain root, and 404.html is served under whatever address
			// was asked for, so asset paths can't be relative.
			paths: { relative: false },
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	]
});
