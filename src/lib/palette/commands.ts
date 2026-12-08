import { goto } from '$app/navigation';
import { notes } from '#lib/notes.js';
import { sessions } from '#lib/sessions.js';
import { site } from '#lib/site.js';
import { terminal } from '#lib/state.svelte.js';
import type { Command } from './types.js';

/**
 * Every command, in the order the palette lists them. It only ever goes where the site already
 * goes; it is a quicker way round. `pathname` is where the palette was opened, since playing a
 * session from another page has to go home first.
 */
export function commandsFor(pathname: string): Command[] {
	const play = (id: string) => () => {
		// The terminal is on the home page; from anywhere else, go there first and it picks it up.
		if (pathname === '/') return void (terminal.wanted = id);
		void goto('/').then(() => (terminal.wanted = id));
	};

	return [
		{ label: 'Home', hint: '/', run: () => void goto('/') },
		{ label: 'Résumé', hint: '/resume/', run: () => void goto('/resume/') },
		{ label: 'PlanSmart', hint: '/plansmart/', run: () => void goto('/plansmart/') },
		{ label: 'Notes', hint: '/notes/', run: () => void goto('/notes/') },
		...notes.map((note): Command => ({
			label: note.title,
			hint: `/notes/${note.slug}/`,
			run: () => void goto(`/notes/${note.slug}/`)
		})),
		...sessions.map((session, index): Command => ({
			label: `Play refinery: ${session.title}`,
			hint: String(index + 1),
			run: play(session.id)
		})),
		{ label: 'Email me', hint: 'mailto', run: () => void (location.href = `mailto:${site.email}`) },
		{
			label: 'refinery on GitHub',
			hint: '↗',
			out: true,
			run: () => window.open(site.refinery, '_blank', 'noopener')
		}
	];
}
