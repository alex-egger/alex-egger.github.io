// Runs after `vite build`, for the one thing SvelteKit can't do on its own.
import { copyFile } from 'node:fs/promises';

// GitHub Pages shows 404.html, at the root, for any address that doesn't exist.
// SvelteKit can only prerender it as a page at /404/, so it gets copied.
await copyFile('build/404/index.html', 'build/404.html');
