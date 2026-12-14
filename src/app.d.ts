// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	interface Navigator {
		// The Network Information API, in the browsers that have it. TypeScript's DOM types leave it
		// out; src/lib/motion/env.ts asks for the data saver and the browser's own estimate of the
		// line through it.
		readonly connection?: { readonly saveData?: boolean; readonly effectiveType?: string };
	}

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
