# alex-egger.github.io

Personal site: home, résumé, the PlanSmart write-up, and notes. Static SvelteKit in TypeScript with
Tailwind. Every page is prerendered to HTML and then hydrated: Svelte runs on the client for what
moves, and xterm.js loads as a chunk of its own for the terminal on the home page. Without
JavaScript every page still reads in full and the terminal shows its poster; with
`prefers-reduced-motion` or the browser's data saver on, nothing moves on its own.

## Look

Content is white on a near-black page, and everything secondary is a grey, so the things that stand
out are the ones that are larger or set in the mono face. There is exactly one other colour, and it
is never used for content: it marks **state**. What is focused, what is current, what is waiting on
the visitor, what is in motion. The progress hairline, the focus ring, the call that waits for a
`y`, the marks along the pipeline as they light, the section that is on the page. If a thing is
lime, something is happening to it.

One band of the page — Selected work on the home page — turns over to a sheet: the same words, the
same rules and the same signal, printed rather than lit. Lime on paper is a stain and not a signal,
so the sheet has its own, a long way down the same hue. Nothing inside the band knows: `.paper` in
`src/styles/paper.css` swaps what the page's tokens mean, and every component that reads them
follows.

Two hairlines run down the page at the edges of the text column, and a screen wider than the column
breaks out of them. Section labels, dates and places are mono captions in square brackets (`.tag`).
The home page opens over a field of light — two slow washes, a survey plate in the corner and a
spot that follows a fine pointer — which is carried down the page more slowly than the words are.

The styling is a set of layers in `src/styles/`, one file each: `tokens.css` (the palette and the
measure), `base.css`, `type.css`, `chrome.css` (the frame, header, footer and section rows),
`prose.css`, `work.css`, `paper.css` (the sheet band), `plate.css` (the plate behind the hero),
`terminal-frame.css`, `terminal-deck.css` and `terminal-gate.css` (the screen, its deck and the
call that waits), `palette.css`, `motion.css` and `print.css`.
`src/styles/index.css` is the one file that imports them, and `src/routes/+layout.svelte` imports
that and nothing else. Printing turns the whole palette over to black on white, so no rule has to
know what colour it was on screen.

The terminal is the one thing on the site with colour of its own, and it is not the site's: it is a
recording of refinery's own TUI, replayed byte for byte. The cursor, the frame and everything around
the screen are the site's.

## Develop

```sh
npm install
npm run dev
npm run check         # svelte-check: types across .svelte, .ts and scripts/
npm run lint          # eslint, with the type-aware rules
npm run format        # prettier --write
npm run format:check  # what CI runs
```

Formatting is Prettier's and nothing else's: tabs, single quotes, semicolons, a line that wraps
near 100 columns, set in `prettier.config.js`. ESLint is told not to have opinions about layout
(`eslint-config-prettier` at the end of `eslint.config.js`), so it only ever reports what is
wrong. Two of its rules are switched off there, each with the reason written beside it.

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

## How the code is arranged

Nothing here is written twice, and no file does more than one thing:

- `src/lib/` — what the pages say (`site`, `resume`, `refinery`, `pipeline`, `sessions`, `notes`)
  and what they do (`motion/`, `terminal/`, `palette/`, `plate/`). Plain modules, typed, no DOM unless
  the thing they do is the DOM.
- `src/lib/components/` — every component, grouped by what it is. Nothing sits loose at the root.
  - `ui/` — the shapes several pages share: `Row` (one section, its label and its number),
    `PageBand` (the title band every reading page opens with), `ItemList` (a row with something on
    the left and the words on the right, generic over its item), `DefinitionGrid` (labelled facts on
    their own rules) and `LinkList`.
  - `sections/` — the home page, one file per section: `Experience`, `Work`, `Skills`, `Writing`,
    `Facts` and `Stats`.
  - `hero/` — `Hero` is the opening, `HeroField` its light, and `Plate` the survey plate behind it,
    over `src/lib/plate/`.
  - `figures/` — the things that illustrate: `Denoise` (a picture resolving out of noise), `Pipeline`
    (the strip on the home page) and `PipelineDiagram` (the same stages in full, in the write-up).
  - `terminal/`, `palette/` — a feature each: a frame, a deck and a controller; a window and a list.
  - `error/` — `NotFound`, the body of the error pages.
- `src/routes/` — the pages, which are lists of the above.
- `docs/` — what is not the site: the résumé’s LaTeX source, which the PDF in `static/` is built from.

A component draws and passes on what the visitor does; the logic it needs lives in a module beside
it. `Terminal.svelte` is a frame around `controller.svelte.ts`; `Palette.svelte` is a window around
`palette/commands.ts` and `palette/search.ts`.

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

`src/lib/components/terminal/Terminal.svelte` replays real refinery sessions in xterm.js, from asciinema
v2 casts in `static/casts/` (gzipped, served as `.cast`). Every byte the TUI wrote is kept, with its
timing. A pause longer than 2.2 s plays six times faster, and of the wait before the first key only
a moment is played. Where the session asked for an approval, the replay stops and asks the visitor:
`y` allows it once, `a` allows that tool for the rest of the run, and the shell never takes `a`,
as in the TUI. After nine seconds without an answer the replay allows the call itself and says so.

It is split three ways, so that each part can be read on its own:

- `src/lib/terminal/replay.ts` is the clock. It has no DOM, so it can be stepped by hand in Node.
- `src/lib/terminal/controller.svelte.ts` holds the replay's state — what is on screen, what is
  waiting, what the visitor said — as runes, so the view updates by reading it. It owns the timers,
  the "always" rule and the pause that survives scrolling.
- `src/lib/terminal/emulator.ts` opens xterm.js and fits the grid to the frame. The emulator is
  the largest thing the page loads and nothing on it is needed to read the page, so it is imported
  after the first frame and an idle moment rather than while the page is still arriving.

Two casts were recorded against a scripted stand-in model. The third ran with no API key, on the
model the TUI runs on this machine. To record one, the TUI runs on a pty with a scratch `HOME`, a
scratch workspace and a fake key; a script types the prompt, keeps everything the TUI writes with
its timing, and marks each approval (`m` events, named `approval`, with the call's text). The cast
ends at an `end` marker. The poster in `static/media/` is a frame of the same session and stands in
until the emulator is up.

## The command palette

`/` or Ctrl/Cmd+K, as in the TUI. The palette lists the pages, the notes, the three sessions and two
links, and the letters of a query match in order, so `ligh` finds the lighthouse. It only goes where
the site already goes. What the commands are is `src/lib/palette/commands.ts`, how a query is
matched is `src/lib/palette/search.ts`, and `src/lib/components/palette/Palette.svelte` is the
window: that it is open, what has been typed, and which row is chosen.

## Motion

`src/lib/motion/`: `decode.ts` resolves the headline the way the TUI's splash does, `reveal.ts`
brings sections in as they are scrolled to, `count.ts` counts the figures up, `readout.ts` keeps the
section and the scroll position at the lower left current and marks the section that is on the page,
and `denoise.ts` draws the lighthouse out of noise on a canvas. `mountMotion()` in `+layout.svelte`
runs them after every navigation, and a page change goes through the View Transitions API where the
browser has one.

Where the browser can tie an animation to the scroll, the movement is the scroll's: the rules that
open each section are drawn as far across as the section is far into the window, the marks along the
pipeline light one after another as the reader moves through them, and the light behind the hero is
carried down the page more slowly than the words. Without that, each of them plays once on arrival.
A row answers the pointer with a wash drawn across from the left; the corners of the terminal frame
lengthen and take the state colour while the screen is in use.

Nothing moves on its own for a visitor who has asked for less movement, and nothing is held back for
one whose browser has no script: the words are all in the HTML, and the movement is added on top.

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
standfirst treatment from `src/styles/prose.css`.

## Publish

`.github/workflows/deploy.yml` checks formatting, lints, type-checks and builds every push and pull
request, and publishes the result when a push lands on `main`. The publish job needs the repository to be named
`alex-egger.github.io` and Pages set to **GitHub Actions** as its source, so the site is
served from the domain root.

1. Create the public repository `alex-egger.github.io`.
2. In the repository settings, Pages → Source → **GitHub Actions**.
3. Push `main`. The build runs `npm ci`, `npm run format:check`, `npm run lint`, `npm run check`
   and `npm run build`, uploads `build/`, and deploys it.

A push to any other branch builds and checks, and publishes nothing, so work that should go out
has to reach `main` first.
