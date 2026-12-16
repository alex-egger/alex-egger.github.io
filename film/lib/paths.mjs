// Where a file named in a reel file or in a cue file is looked for, in one
// place for the command and for the scenes. A path is taken as it is given
// (absolute, or relative to the folder the command runs in) and then under each
// folder given. For a reel that is its own folder, the repository root and the
// footage root; for a file named inside a cue it is the repository root and the
// footage root. The first one that exists wins, and null means none does.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function resolveInput(p, dirs = []) {
	const candidates = [p, ...dirs.map((d) => resolve(d, p))];
	for (const c of candidates) {
		if (existsSync(c)) return resolve(c);
	}
	return null;
}
