import type { Contact } from './types.js';

/** How much of a turn after finding the last contact the sweep takes to lose it, as the stylesheet draws the fade. */
const FADED = 0.55;
/** A stop is written this far past the one before it, so that a number steps where it should instead of sliding. */
const HAIR = 0.00001;
/** How many decimals a stop is written with. */
const PLACES = 3;

/*
 * The range the dial shows: nothing, then the range of whatever the sweep found last, from
 * the moment it finds it until the contact has faded. It comes back as keyframes, because a
 * keyframe's stops cannot be read off a variable, so they are worked out here from the contacts
 * themselves and the two cannot disagree.
 */
export function rangeKeyframes(found: Contact[]): string {
	const stop = (share: number) => `${(share * 100).toFixed(PLACES)}%`;
	const none = '--kilometres: 0; --tenths: 0;';
	// In the order the sweep reaches them, whatever order they were placed in.
	const placed = [...found].sort((a, b) => a.at - b.at);

	const first = placed[0];
	if (!first) return `@keyframes plate-range{0%, 100% { ${none} }}`;
	const rules: string[] = [`0%, ${stop(first.at)} { ${none} }`];

	let until = first.at;
	for (const [index, contact] of placed.entries()) {
		const next = placed[index + 1];
		// A contact found late enough in the turn is still lit when the turn comes round again, so
		// its range holds until then: a stop past the end of a turn would be no stop at all.
		until = Math.min(next ? next.at : contact.at + FADED, 1);
		const shown = `--kilometres: ${Math.floor(contact.tenths / 10)}; --tenths: ${contact.tenths % 10};`;
		rules.push(`${stop(contact.at + HAIR)}, ${stop(until)} { ${shown} }`);
	}

	if (until < 1) rules.push(`${stop(until + HAIR)}, 100% { ${none} }`);
	return `@keyframes plate-range{${rules.join('')}}`;
}
