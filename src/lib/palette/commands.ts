import { goto } from '$app/navigation';
import { site } from '#lib/site.js';
import type { Command } from './types.js';

/**
 * Every command, in the order the palette lists them. It only ever goes where the site already
 * goes; it is a quicker way round.
 */
export function commandsFor(): Command[] {
	return [
		{ label: 'Home', hint: '/', run: () => void goto('/') },
		{ label: 'Résumé', hint: '/resume/', run: () => void goto('/resume/') },
		{ label: 'PlanSmart', hint: '/plansmart/', run: () => void goto('/plansmart/') },
		{ label: 'How refinery works', hint: '/refinery/', run: () => void goto('/refinery/') },
		{ label: 'Email me', hint: 'mailto', run: () => void (location.href = `mailto:${site.email}`) },
		{
			label: 'refinery on GitHub',
			hint: '↗',
			out: true,
			run: () => window.open(site.refinery, '_blank', 'noopener')
		}
	];
}
