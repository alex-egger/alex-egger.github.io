// Runs after `vite build`, for two things SvelteKit can't do on its own.
import { copyFile, readdir, rm, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';

// GitHub Pages shows 404.html, at the root, for any address that doesn't exist.
// SvelteKit can only prerender it as a page at /404/, so it gets copied.
await copyFile('build/404/index.html', 'build/404.html');

// No page hydrates, so nothing loads the client bundle that is copied into build/.
// The stylesheets and fonts stay, and the scripts go.
async function dropScripts(dir) {
	for (const name of await readdir(dir)) {
		const path = join(dir, name);
		if ((await stat(path)).isDirectory()) {
			await dropScripts(path);
		} else if (['.js', '.mjs', '.json', '.map'].includes(extname(path))) {
			await rm(path);
		}
	}
}
await dropScripts('build/_app');
