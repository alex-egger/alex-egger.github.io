// The little that more than one component needs to know about the page.

// Whether the command palette is open: while it is, it has the keyboard.
export const palette = $state({ open: false });

// A session the palette asked the terminal to play, if any.
export const terminal = $state<{ wanted: string | null }>({ wanted: null });
