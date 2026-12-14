# alex-egger.github.io

Personal site: home, résumé and two write-ups, PlanSmart and refinery. Static SvelteKit in TypeScript with
Tailwind. Every page is prerendered to HTML and then hydrated: Svelte runs on the client for what
moves, and the terminal on the home page is a recording that plays where it may. Without
JavaScript every page still reads in full and the terminal shows its poster; with
`prefers-reduced-motion` or the browser's data saver on, nothing moves on its own.

## Look

Content is white on a near-black page, and everything secondary is a grey, so the things that stand
out are the ones that are larger or set in the mono face. There is exactly one other colour, and it
is never used for content: it marks **state**. What is focused, what is current, what is waiting on
the visitor, what is in motion. The progress hairline, the focus ring, the marks along the
pipeline as they light, the section that is on the page. If a thing is lime, something is happening
to it.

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
measure), `base.css`, `type.css`, `chrome.css` (the frame, header, footer, section rows and the
keys), `prose.css`, `work.css`, `paper.css` (the sheet band), `plate.css` (the plate behind the
hero), `terminal-frame.css` (the screen), `palette.css`, `motion.css` and `print.css`.
`src/styles/index.css` is the one file that imports them, and `src/routes/+layout.svelte` imports
that and nothing else. Printing turns the whole palette over to black on white, so no rule has to
know what colour it was on screen.

The terminal is the one thing on the site with colour of its own, and it is not the site's: it is a
recording of refinery's own TUI, on film. The frame and everything around the screen are the
site's; everything inside the screen is the recording.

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
npm run cards    # redraws the four link-preview pictures in static/media
```

## Link cards

A chat window or a mail client shows a link's picture a few hundred pixels wide, where a capture of
the page's first screen is a dark rectangle. So each page's picture is a card: a headline in the
site's own type over a picture the site already has, at 1200 by 630. `scripts/link-cards.ts` writes
one HTML file per card, photographs it with headless Chromium and saves it as
`static/media/preview-<page>.jpg`. It needs `chromium` and `ffmpeg` on the path. The words and the
layout are in the script, so a card is redrawn whenever its headline changes; `previews` in
`src/lib/site.ts` names each file and says what is on it.

## The home page

A résumé in page form: what I do, where I've worked, what I built and what I know.
refinery's own feature list stays in its README; here it gets a paragraph, a few figures and a
terminal. The figures live in `src/lib/refinery.ts`, counted in the repository (`cargo test`, `wc`
over `src`, a grep for `unsafe`).

## How the code is arranged

Nothing here is written twice, and no file does more than one thing:

- `src/lib/` — what the pages say (`site`, `resume`, `refinery`, `pipeline`, `piece`)
  and what they do (`motion/`, `terminal/`, `palette/`, `plate/`, and `media`, the files each clip
  is kept in). Plain modules, typed, no DOM unless the thing they do is the DOM.
- `src/lib/components/` — every component, grouped by what it is. Nothing sits loose at the root.
  - `ui/` — the shapes several pages share: `Row` (one section, its label and its number),
    `PageBand` (the title band every reading page opens with), `ItemList` (a row with something on
    the left and the words on the right, generic over its item), `DefinitionGrid` (labelled facts on
    their own rules), `LinkList` and `PreviewImage` (the picture a link preview shows for a page).
  - `sections/` — the home page, one file per section: `Stats`, `WhyBand`, `Experience`, `Work`,
    `More`, `Why`, `Skills` and `Contact`.
  - `hero/` — `Hero` is the opening, `HeroField` its light, and `Plate` the survey plate behind it,
    over `src/lib/plate/`.
  - `figures/` — the things that illustrate: `Denoise` (a picture resolving out of noise), `Clip`
    (a clip that plays where it may and is a still where it may not), `Pipeline`
    (the strip on the home page) and `PipelineDiagram` (the same stages in full, in the write-up).
  - `terminal/`, `palette/` — a feature each: the recording in its frame; a window and a list.
  - `error/` — `NotFound`, the body of the error pages.
- `src/routes/` — the pages, which are lists of the above.
- `scripts/` — `postbuild.ts`, which runs after the build, and `link-cards.ts`, which draws the
  link-preview pictures.
- `docs/` — what is not the site: the résumé’s LaTeX source, which the PDF in `static/` is built from.

A component draws and passes on what the visitor does; the logic it needs lives in a module beside
it. `Demo.svelte` is a frame around a recording, with `terminal/pane.ts` beside it to say when the
pane runs wider than the screen; `Palette.svelte` is a window around `palette/commands.ts` and
`palette/search.ts`.

## Data

What the pages say lives in `src/lib/`, typed, so that nothing is written twice:

- `site.ts` — the name, the address, the links, the citizenship and clearance lines, and each
  page's link-preview card. Beside it, `analytics` is the page-view counter.
- `resume.ts` — the résumé's entries, education and skills, in the words of the one-page PDF. The
  home page shows the short form of the same entries: `years` in place of the months, `line` in
  place of the bullets, and a skill's `short` list.
- `refinery.ts` — refinery's figures, counted in its repository; the résumé's refinery entry reads
  them from here, so they are counted once.
- `pipeline.ts` — the seven stages of PlanSmart's analysis, as the write-up's diagram gives them and
  as the home page's strip does.
- `piece.ts` — the shared `Piece` type and the date formatter the write-up's page band and the feed
  use.

## The terminal

`src/lib/components/terminal/Demo.svelte` plays a recording of refinery's own TUI inside the frame
the site draws, with `static/media/refinery-demo-poster.webp` standing in until it does. It is a
video rather than a GIF for three reasons: it is rendered at the size it is shown at, where a GIF was
rendered smaller and scaled up; it runs at 25 frames a second rather than 10, so typing looks like
typing; and it is streamed rather than downloaded whole before it can move. Nothing is fetched until
it is asked to play, which is why the poster is what the page is built with. Which file it is taken
from is the browser's choice; see "The video files" below.

It plays only where it may. For a visitor who has asked for `prefers-reduced-motion`, whose browser
reports the data saver, or whose connection the browser rates at 2G or slower, it is a still; off
screen it pauses, and without script the poster is all there is.

From the small breakpoint up the recording is shown in a screen that scrolls. It is wider than the
screen, so `src/lib/terminal/pane.ts` watches for that: while the pane runs wider than the screen it
marks it and gives the keyboard a stop it can scroll from, and the hint under the frame says the
rest is a scroll away. On a phone there is no room for that, so the whole take is fitted to the
column and a button over it opens the video in the full screen, where it plays whatever the page
would have decided for it. `src/styles/terminal-frame.css` says when each of those is; the component
says what the button does.

## The video files

The four takes on the site are each kept in four files: AV1 and H.264, at the size they are shown
at from the small breakpoint up and at half of that for a phone. `src/lib/media.ts` lists them for
each take, and `Clip.svelte` and `Demo.svelte` take a list as `sources` and write each entry as a
`<source>`. A browser takes the first file that is meant for its screen and whose coding it can
play. The hero costs a phone that plays AV1 644 KB where it cost 2.8 MB, and an iPhone 1.1 MB.
Every file opens with its index, so the first frame does not wait for the last.

Three of the takes have no masters. Their files were made from the clips as they were first
published, so the untouched originals are in this repository's history and nowhere else. The
fourth, `refinery-signal`, was generated for the site on 2026-12-14: MiniMax's H3 was given a frame
of `refinery-at-dusk` as first frame and last frame alike and asked for the plant's lamps to come on
in turn, and its last third of a second was crossed into its first so that the loop has no seam.
The file it was cut from is not kept in the repository. Each file is made with ffmpeg, and a phone
file is the same command with `-vf scale=1080:486:flags=lanczos` (the hero) or
`-vf scale=672:384:flags=lanczos` (the other three) added:

```sh
ffmpeg -i original.mp4 -c:v libsvtav1 -preset 6 -crf <n> -pix_fmt yuv420p -movflags +faststart -an out.mp4
ffmpeg -i original.mp4 -c:v libx264 -preset slow -crf <n> -pix_fmt yuv420p -movflags +faststart -an out.mp4
```

| take                         | AV1, wide | AV1, phone | H.264, wide | H.264, phone |
| ---------------------------- | --------- | ---------- | ----------- | ------------ |
| `refinery-demo`              | 40        | 44         | 24          | 22           |
| `refinery-at-dusk`           | 50        | 46         | 28          | 28           |
| `plans-read-by-a-lime-light` | 40        | 46         | 28          | 28           |
| `refinery-signal`            | 46        | 46         | 30          | 28           |

The hero is kept gentler than its scores alone would ask for. Its opening second is fine lines, and
they are the first thing a harder setting gives up. The numbers clip sits dimmed behind the figures,
where nothing of that shows. The codec string in each `type` is read from the file's own header, the
`av1C` or `avcC` box, level included.

## The command palette

`/` or Ctrl/Cmd+K, as in the TUI. The palette lists the pages and two links, and the letters of a
query match in order. It only goes where the site already goes. What the commands are is `src/lib/palette/commands.ts`, how a query is
matched is `src/lib/palette/search.ts`, and `src/lib/components/palette/Palette.svelte` is the
window: that it is open, what has been typed, and which row is chosen.

## The counter

Page views are counted by Umami, a hosted counter that sets no cookie: one request for each page
viewed, and nothing kept in the browser. What it notes is written out on `/privacy/`. The whole of
it is `analytics` in `src/lib/site.ts`: the script's address, the site's id, and the one host it
answers for. With the id empty nothing is loaded, nothing is counted and the footer says the site
tracks nothing; with the id filled in, the footer says there are no cookies and links to that page.
A browser set to ask sites not to track it is left out of the count.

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

The PlanSmart write-up is one Markdown file, `src/content/plansmart.md`, which exports its
metadata from a module script for the page band, the feed and the sitemap to read:

```md
<script module>
	export const metadata = {
		title: 'Title',
		description: 'One or two sentences.',
		date: '2026-12-03'
	};
</script>
```

For a pipeline, use `PipelineDiagram.svelte`: a list of stages that runs across the page on a wide
screen and down a rule on a phone. A small box-drawing diagram can still go in a fenced code block,
so the whitespace survives.

Italics are `_underscores_`. mdsvex 1.2 turns a single asterisk into `<strong>`, so `*text*`
comes out bold, the same as `**text**`. A write-up that opens with an italic paragraph gets the
standfirst treatment from `src/styles/prose.css`.
