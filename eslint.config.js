// ESLint's job is the half Prettier does not do: what is wrong, rather than what is untidy.
// Prettier owns layout, so every rule that would argue with it is switched off at the bottom.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

// The rules that need the type checker. They are the ones worth having here: this site's code is
// mostly timers, promises and observers, and a promise nobody awaits is the mistake that is
// easiest to make and hardest to see.
const typeAware = {
	'@typescript-eslint/no-floating-promises': 'error',
	'@typescript-eslint/no-misused-promises': 'error',
	'@typescript-eslint/await-thenable': 'error',
	'@typescript-eslint/no-unnecessary-type-assertion': 'error'
};

export default ts.config(
	{
		// Generated, or served as it is.
		ignores: ['.svelte-kit/', 'build/', 'node_modules/', 'static/']
	},
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node }
		},
		rules: {
			/*
			 * resolve() from $app/paths is there for an app served under a base path. This one is
			 * served from the domain root — there is no base, and paths.relative is false — and its
			 * links carry the trailing slash the prerendered directories are written with, which
			 * resolve() would take off. If the site ever moves under a base path, this is the first
			 * rule to put back.
			 */
			'svelte/no-navigation-without-resolve': 'off'
		}
	},
	{
		files: ['**/*.ts'],
		languageOptions: {
			parserOptions: { projectService: true }
		},
		rules: typeAware
	},
	{
		// Svelte components are not files TypeScript knows about, so they are named to it here.
		// The plugin's own parser reads .svelte and .svelte.ts alike, and hands the script it finds
		// to the parser named here, so both need it.
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		},
		rules: typeAware
	},
	{
		/*
		 * Every {@html} on this site renders markup written in this repository: the résumé's
		 * bullets and skill lists in src/lib/resume.ts, the <script> tags the layout and the
		 * pages build from JSON, and the one stylesheet the plate builds for its dial from the
		 * contacts in src/lib/plate. Nothing a visitor types or uploads reaches any of them.
		 */
		files: [
			'src/routes/+layout.svelte',
			'src/routes/+page.svelte',
			'src/routes/resume/+page.svelte',
			'src/routes/refinery/+page.svelte',
			'src/routes/plansmart/+page.svelte',
			'src/lib/components/figures/Plate.svelte'
		],
		rules: { 'svelte/no-at-html-tags': 'off' }
	},
	prettier,
	...svelte.configs.prettier
);
