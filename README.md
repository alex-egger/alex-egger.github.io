# alex-egger.github.io

Personal site: home, résumé, the PlanSmart write-up, and notes. Static SvelteKit in TypeScript with
Tailwind. Every page is prerendered to HTML and then hydrated: Svelte runs on the client for what
moves, and xterm.js loads as a chunk of its own for the terminal on the home page. Without
JavaScript every page still reads in full and the terminal shows its poster; with
`prefers-reduced-motion` or the browser's data saver on, nothing moves on its own.

## Look

One colour, and it is white: a near-black page, white words, greys for everything secondary, and no
accent anywhere, so the only things that stand out are the ones that are larger or set in the mono
face. Two hairlines run down the page at the edges of the text column, and a screen wider than the
column breaks out of them. Section labels, dates and places are mono captions in square brackets
(`.tag` in `layout.css`). The palette lives in `layout.css` as tokens; printing turns the whole set
over to black on white, so no rule has to know what colour it was on screen.

The terminal is the one thing on the site with colour in it, and it is not the site's: it is a
recording of refinery's own TUI, replayed byte for byte. The cursor, the frame and everything
around the screen are the site's, and are white.

## Develop

```sh
npm install
npm run dev
npm run check   # svelte-check
```

## Build and preview

```sh
npm run build    # writes ./build
npm run preview
```

## The home page

A résumé in page form: what I do, where I've worked, what I built, what I know, what I've written.
refinery's own feature list stays in its README; here it gets a paragraph, a few figures and a
terminal. The figures live in `src/lib/refinery.ts`, counted in the repository (`cargo test`, `wc`
over `src`, a grep for `unsafe`).

## Data

What the pages say lives in `src/lib/`, typed, so that nothing is written twice:

- `site.ts` — the name, the address, the links.
- `resume.ts` — the résumé's entries, education and skills, in the words of the one-page PDF. The
  home page shows the short form of the same entries: `years` in place of the months, `line` in
  place of the bullets, and a skill's `short` list.
- `refinery.ts` — refinery's figures, counted in its repository; the résumé's refinery entry reads
  them from here, so they are counted once.
- `pipeline.ts` — the seven stages of PlanSmart's analysis, as the write-up's diagram gives them and
  as the home page's strip does.
- `sessions.ts` — the three recorded sessions. `notes.ts` — the notes, their dates and the shared
  `Piece` type that the feed uses for the write-up too.

## The terminal

`src/lib/components/Terminal.svelte` replays real refinery sessions in xterm.js, from asciinema v2
casts in `static/casts/` (gzipped, served as `.cast`). Every byte the TUI wrote is kept, with its
timing. A pause longer than 2.2 s plays six times faster, and of the wait before the first key only
a moment is played. Where the session asked for an approval, the replay stops and asks the visitor:
`y` allows it once, `a` allows that tool for the rest of the run, and the shell never takes `a`,
as in the TUI. After nine seconds without an answer the replay allows the call itself and says so.
`src/lib/terminal/replay.ts` is the clock; it has no DOM, so it can be stepped by hand in Node.

Two casts were recorded against a scripted stand-in model. The third ran with no API key, on the
model the TUI runs on this machine. To record one, the TUI runs on a pty with a scratch `HOME`, a
scratch workspace and a fake key; a script types the prompt, keeps everything the TUI writes with
its timing, and marks each approval (`m` events, named `approval`, with the call's text). The cast
ends at an `end` marker. The poster in `static/media/` is a frame of the same session and stands in
until the emulator is up.

## The command palette

`/` or Ctrl/Cmd+K, as in the TUI. `Palette.svelte` lists the pages, the notes, the three sessions and
two links, and the letters of a query match in order, so `ligh` finds the lighthouse. It only goes
where the site already goes.

## Motion

`src/lib/motion/`: `decode.ts` resolves the headline the way the TUI's splash does, `reveal.ts`
brings sections in as they are scrolled to, `count.ts` counts the figures up, `readout.ts` keeps the
section and the scroll position at the lower left current, and `denoise.ts` draws the lighthouse out
of noise on a canvas. `mountMotion()` in `+layout.svelte` runs them after every navigation, and a
page change goes through the View Transitions API where the browser has one.

## Writing

Notes are Markdown files in `src/content/notes/`, named `YYYY-MM-DD-slug.md`. Each one
exports its metadata from a module script:

```md
<script module>
	export const metadata = {
		title: 'Title',
		description: 'One or two sentences.',
		date: '2026-12-03'
	};
</script>
```

A note becomes `/notes/slug/`, and is picked up by the notes index, the feed and the sitemap.
For a pipeline, use `PipelineDiagram.svelte`: a list of stages that runs across the page on a wide
screen and down a rule on a phone. A small box-drawing diagram can still go in a fenced code block,
so the whitespace survives.

Italics are `_underscores_`. mdsvex 1.2 turns a single asterisk into `<strong>`, so `*text*`
comes out bold, the same as `**text**`. A write-up that opens with an italic paragraph gets the
standfirst treatment from `layout.css`.

## Publish

`.github/workflows/deploy.yml` builds and type-checks every push and pull request, and publishes the
result when a push lands on `main`. The publish job needs the repository to be named
`alex-egger.github.io` and Pages set to **GitHub Actions** as its source, so the site is
served from the domain root.

1. Create the public repository `alex-egger.github.io`.
2. In the repository settings, Pages → Source → **GitHub Actions**.
3. Push `main`. The build runs `npm ci`, `npm run check` and `npm run build`, uploads `build/`,
   and deploys it.

A push to any other branch builds and checks, and publishes nothing, so work that should go out
has to reach `main` first.
