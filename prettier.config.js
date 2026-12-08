// The house style: tabs, single quotes, semicolons, and a line that wraps near 100 columns.
// Prettier owns formatting and nothing else; ESLint is told not to have opinions about layout
// (see eslint.config.js), so the two never argue.
/** @type {import('prettier').Config} */
export default {
	useTabs: true,
	singleQuote: true,
	semi: true,
	printWidth: 100,
	trailingComma: 'none',
	plugins: ['prettier-plugin-svelte'],
	overrides: [
		{
			files: '*.svelte',
			options: { parser: 'svelte' }
		},
		{
			// YAML cannot be indented with tabs, so the workflow keeps its spaces.
			files: ['*.yml', '*.yaml'],
			options: { useTabs: false }
		}
	]
};
