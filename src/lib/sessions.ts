// Three sessions recorded from refinery itself and replayed in the terminal on the home page. Each
// is an asciinema cast of what the program wrote, with its timing, and a marker wherever a call
// waited for an answer. How they were made is in the README.
export type Session = {
	id: string;
	// On the tab.
	title: string;
	src: string;
	// What shows with no script.
	poster: string;
	alt: string;
	// How it was recorded.
	note: string;
};

export const sessions: Session[] = [
	{
		id: 'map',
		title: 'Map the crate',
		src: '/casts/map.cast',
		poster: '/media/refinery-hero.webp',
		alt: 'refinery in a terminal: the welcome card, then a prompt typed with an @ mention, the agent’s first read waiting above the input box for an answer, and once it is allowed, a table that maps the crate.',
		note: 'a scripted stand-in model'
	},
	{
		id: 'fan',
		title: 'Fan out, then a shell check',
		src: '/casts/fan.cast',
		poster: '/media/refinery-swarm.webp',
		alt: 'refinery’s terminal UI during a fan-out: the call to start three research subagents waits for an answer, then a live table lists the three, one per layer of the crate, each in its own git worktree; then a shell command asks before it runs.',
		note: 'a scripted stand-in model'
	},
	{
		id: 'nokey',
		title: 'No key: a lighthouse',
		src: '/casts/nokey.cast',
		poster: '/media/refinery-nokey.webp',
		alt: 'refinery’s terminal UI with no API key: a prompt asks for a lighthouse at dusk, the model on the machine asks to draw it and waits, and the screen says it is drawing with SD-Turbo on this machine.',
		note: 'a live session with no API key'
	}
];
