// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		/** Which surface a page is built on: paper under ink chrome, or the TUI's own void. */
		interface PageData {
			theme?: 'light' | 'dark';
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
