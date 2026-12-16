// The film system's one configuration file, read by everything on the node side.
// The paths in it are either absolute (the footage root, which lives outside this
// repository and must never be copied into it) or relative to the repository root
// (the work folder and the encoded media). The design size and the frame rate are
// the reel's own: every part is drawn and checked against them.
import { readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The repository root, found from this file's own place: film/lib/ is two levels down.
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function repoRoot() {
	return REPO_ROOT;
}

// Absolute, from a config path: relative paths sit against the repository root.
function againstRoot(p) {
	return isAbsolute(p) ? p : resolve(join(REPO_ROOT, p));
}

export function loadConfig() {
	const path = join(REPO_ROOT, 'film', 'film.config.json');
	let raw;
	try {
		raw = readFileSync(path, 'utf8');
	} catch {
		throw new Error(`cannot read ${path}`);
	}
	let c;
	try {
		c = JSON.parse(raw);
	} catch (err) {
		throw new Error(`${path}: not valid JSON (${err.message})`, { cause: err });
	}
	for (const key of ['footage', 'work', 'media', 'width', 'height', 'fps']) {
		if (c[key] === undefined) throw new Error(`${path}: missing "${key}"`);
	}
	if (!Number.isInteger(c.width) || c.width <= 0)
		throw new Error(`${path}: "width" must be a whole number of pixels`);
	if (!Number.isInteger(c.height) || c.height <= 0)
		throw new Error(`${path}: "height" must be a whole number of pixels`);
	if (!Number.isFinite(c.fps) || c.fps <= 0) throw new Error(`${path}: "fps" must be a frame rate`);
	return {
		footage: againstRoot(c.footage),
		work: againstRoot(c.work),
		media: againstRoot(c.media),
		width: c.width,
		height: c.height,
		fps: c.fps
	};
}
