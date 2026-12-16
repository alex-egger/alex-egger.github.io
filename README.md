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

One band of the home page, the record (experience, skills and the why), turns over to a sheet: the
same words, the same rules and the same signal, printed rather than lit. Lime on paper is a stain
and not a signal, so the sheet has its own, a long way down the same hue. Nothing inside the band
knows: `.paper` in `src/styles/paper.css` swaps what the page's tokens mean, and every component
that reads them follows.

Two hairlines run down the page at the edges of the text column, and a screen wider than the column
breaks out of them. Section labels, dates and places are mono captions in square brackets (`.tag`).
The header is a pill of glass that floats over the page, standing 0.75rem in from the top and both
sides of the window, with Email me at its right end. On the home page it is over the film from the
first pixel, with the lighter glass the film asks for, and it takes the page's glass as the first
screen scrolls away; on every other page nothing of it is visible at the top, and it condenses into
glass as the page scrolls. The home page opens on a title card over a film, and its last card stands
over the same film. The survey plate is the whole of the statement's screen, behind its sentence.

The styling is a set of layers in `src/styles/`, one file each: `tokens.css` (the palette and the
measure), `base.css`, `type.css`, `chrome.css` (the frame, header, footer, section rows and the
keys), `film.css` (a film that fills the surface behind a section), `prose.css`, `work.css`,
`shots.css` (the home page's screens that are one shot each), `tiles.css` (the work section's
tiles), `paper.css` (the sheet band), `plate.css` (the plate behind the statement),
`terminal-frame.css` (the screen), `palette.css`, `motion.css` and `print.css`.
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

A claim, the proof of it, and the record behind them: what I do, where I've worked, what I built
and what I know. It is read in screens, one shot each: a title card over a film; refinery's
recording as the product shot; the figures over the dusk clip; what goes wrong on a screen of its
own over the survey plate; the work as four tiles; the record on a sheet of paper; and a last card
over the plant film. The sections are numbered 01 to 07: refinery, What goes wrong,
The work, Experience, Skills, Why, Contact.

The film behind the first screen is the site's reel: the generated shots with the software drawn
over them, cut in the order of the chain (sense, plan, effect, verify), each chapter opened by one
of the 8-bit tiles, and the close at sunrise. The card is one screen of the window entire, the film
running under the header to the very top of it: the tag at the top, and the words centred at the
foot, with the facts in one small row at the bottom. The card stands over the flight and the ship
and then steps aside, so the reel is seen whole; it comes back when the reel goes round again, and
while the film is held. The name, the email and the résumé stay in the header the whole time. A
round cue at the foot centre follows the fold down to the proof, and a control at the foot right
corner pauses the film while it may play; a paused film keeps its frame. The plant read three
ways, as a plan, as a terminal and as a swarm, is the film behind the last card.

The work is four tiles, one column below 40rem and two above it. Each opens on an illustration drawn
as pixel art on one grid, 160 by 100, its lamps lit and reflected in the water: all four were
generated for the site on 2026-12-14, the last three with the refinery tile as their style
reference, and each is kept 800 and 1280 wide. refinery and PlanSmart put the picture, the name and
the line inside one link to their page; lembas and istari have no page of their own yet, so theirs
stand outside a link.
refinery's own feature list stays in its README; here it gets the terminal as the product shot, a
paragraph on what a harness is, the chain drawn under it, and a few figures. The figures live in
`src/lib/refinery.ts`, counted in the repository (`cargo test`, `wc` over `src`, a grep for
`unsafe`).

The chain is four pictures in the order a harness runs: sense, plan, effect, verify. A radar mast
sweeps a plant, a crane lowers a beam along one path, an arm welds one seam, a swarm circles a
stack. They are pixel art on the tiles' grid, drawn on 2026-12-14 with the refinery tile as their
style reference, 800 and 1280 wide like the tiles, and each has one line of its own, set in the
page. They stand as one strip: a pair below 80rem and four across from it, in
`src/styles/chain.css`.

Under the definition stands the block that widens the lighthouse into what it was part of: eleven
more pictures refinery drew on 15 December 2026, asked for in plain words with the provider set
to local. The transcript of each ask sits beside its picture, the picture resolves
out of noise the way SD-Turbo drew it, a row of twelve small copies chooses which ask is on show
(the twelfth is the reading, where the model asked to look at what it had drawn), and the four
clauses of the definition are each shown at work beneath. Every line of the transcript is the
session's own, and is kept in `src/lib/draws.ts`; the session's scrollback and the eleven pictures
are kept outside the repository, under `~/Pictures/site-refinery-draws-2026-12-15/`.

## How the code is arranged

Nothing here is written twice, and no file does more than one thing:

- `src/lib/`: what the pages say (`site`, `resume`, `refinery`, `pipeline`, `piece`)
  and what they do (`motion/`, `terminal/`, `palette/`, `plate/`, and `media`, the files each clip
  is kept in). Plain modules, typed, no DOM unless the thing they do is the DOM.
- `src/lib/components/`: every component, grouped by what it is. Nothing sits loose at the root.
  - `ui/`: the shapes several pages share: `Row` (one section, its label and its number),
    `PageBand` (the title band every reading page opens with), `ItemList` (a row with something on
    the left and the words on the right, generic over its item), `DefinitionGrid` (labelled facts on
    their own rules), `LinkList` and `PreviewImage` (the picture a link preview shows for a page).
  - `sections/`: the home page, one file per section: `Hero` (the opening, a title card over a
    film), `Product`, `Stats`, `Statement`, `Work`, `Experience`, `Skills`, `Why` and `Contact`.
  - `figures/`: the things that illustrate: `Denoise` (a picture resolving out of noise), `Clip`
    (a clip that plays where it may and is a still where it may not), `Film` (the same, filling the
    surface behind a section and built as its poster), `Plate` (the survey plate behind the
    statement, over `src/lib/plate/`) and `PipelineDiagram` (the pipeline in full, in the write-up).
  - `terminal/`, `palette/`: a feature each: the recording in its frame; a window and a list.
  - `error/`: `NotFound`, the body of the error pages.
- `src/routes/`: the pages, which are lists of the above.
- `scripts/`: `postbuild.ts`, which runs after the build, and `link-cards.ts`, which draws the
  link-preview pictures.
- `docs/`: what is not the site: the résumé’s LaTeX source, which the PDF in `static/` is built from.

A component draws and passes on what the visitor does; the logic it needs lives in a module beside
it. `Demo.svelte` is a frame around a recording, with `terminal/pane.ts` beside it to say when the
pane runs wider than the screen; `Palette.svelte` is a window around `palette/commands.ts` and
`palette/search.ts`.

## Data

What the pages say lives in `src/lib/`, typed, so that nothing is written twice:

- `site.ts`: the name, the address, the links, the citizenship and clearance lines, and each
  page's link-preview card. Beside it, `analytics` is the page-view counter.
- `resume.ts`: the résumé's entries, education and skills, in the words of the one-page PDF. The
  home page shows the short form of the same entries: `years` in place of the months, `line` in
  place of the bullets, and a skill's `short` list.
- `refinery.ts`: refinery's figures, counted in its repository; the résumé's refinery entry reads
  them from here, so they are counted once.
- `pipeline.ts`: the seven stages of PlanSmart's analysis, as the write-up's diagram gives them.
- `piece.ts`: the shared `Piece` type and the date formatter the write-up's page band and the feed
  use.

## The terminal

`src/lib/components/terminal/Demo.svelte` plays a recording of refinery's own TUI inside the frame
the site draws, with `static/media/refinery-demo-poster.webp` standing in until it does. On the
home page it is the product shot, right after the title card: it is given nearly the whole width,
capped by the height of the viewport so that it can be seen whole. It is a video rather than a GIF
for three reasons: it is rendered at the size it is shown at, where a GIF was rendered smaller and
scaled up; it runs at 25 frames a second rather than 10, so typing looks like typing; and it is
streamed rather than downloaded whole before it can move. Nothing is fetched until it is asked to
play, which is why the poster is what the page is built with. Which file it is taken from is the
browser's choice; see "The video files" below.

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

The five takes on the site are each kept in four files: AV1 and H.264, at the size they are shown
at from the small breakpoint up and at half of that for a phone. The film behind the home page's
first screen is the exception: a phone is given the same frames in another framing rather than a
smaller file, a tall crop around the lit column, because the screen it fills is tall and the wide
frame would be cut to a sliver of its middle. `src/lib/media.ts` lists them for each take, and
`Clip.svelte`, `Film.svelte` and `Demo.svelte` take a list as `sources` and write each entry as a
`<source>`. A browser takes the first file that is meant for its screen and whose coding it can
play. The product shot costs a phone that plays AV1 644 KB where it cost 2.8 MB, and an iPhone
1.1 MB. Every file opens with its index, so the first frame does not wait for the last.

No take has its master in the repository. Three were made from the clips as they were first
published, so the untouched originals are in this repository's history and nowhere else. The other
two were generated for the site on 2026-12-14. `refinery-signal` was MiniMax's H3 given a frame of
`refinery-at-dusk` as first frame and last frame alike and asked for the plant's lamps to come on
in turn, and its last third of a second was crossed into its first so that the loop has no seam;
the file it was cut from is not kept in the repository. `hero-reel`, the film behind the home page's first screen, is the site's reel: the shots, the
screens drawn over them, one 8-bit tile crossed in and out of its neighbours and two more half-second dissolves (the ship into the chart as the title
steps aside, the bench card into the plant), cut and joined by
the film system in `film/` (its
README says how), from masters that are not kept in the repository either. Its phone file is not
the wide reel made small but another cut, the footage alone, eight shots, 30 seconds, because the
screens drawn over the wide reel would be cut to nothing in a tall frame: the wide reel is joined
at 1920 by 1080 and a phone file is `-vf crop=608:1080:656:0,scale=810:1440:flags=lanczos` of
that, from `film/reels/phone.json`. `plant-three-ways`, the
film behind the home page's last card, is the plant read three ways, as a plan, as a terminal
and as a swarm: three clips from the same model, each given the same sharpened frame of
`refinery-at-dusk` as first frame and last frame, joined with 0.25 s dissolves, and its last 8
frames crossed into its first 8 so that it loops too. The generated clips and the joined master
are not kept in the repository. Each file is made with ffmpeg, and a phone file is the same
command with `-vf scale=1080:486:flags=lanczos` (the product shot) or
`-vf scale=672:384:flags=lanczos` (the clip behind the figures and the two write-up takes) added;
the wide files of `plant-three-ways` are the command with `-vf scale=1920:1080:flags=lanczos`
added, and a phone file of it is `-vf crop=810:1440:770:0` rather than the scale the other takes
use:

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
| `plant-three-ways`           | 42        | 48         | 28          | 30           |
| `hero-reel`                  | 42        | 48         | 28          | 30           |

The product shot is kept gentler than its scores alone would ask for. Its opening second is fine
lines, and they are the first thing a harder setting gives up. The numbers clip sits dimmed behind
the figures, where nothing of that shows. The codec string in each `type` is read from the file's
own header, the `av1C` or `avcC` box, level included.

## The command palette

`/` or Ctrl/Cmd+K, as in the TUI. The palette lists the pages and two links, and the letters of a
query match in order. It only goes where the site already goes, which is why the header's button
is not shown on a phone: every place it goes is on the first screen, and answering it means typing.
The key still works wherever there is a keyboard. What the commands are is `src/lib/palette/commands.ts`, how a query is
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
section and the scroll position at the left edge current and marks the section that is on the page,
and `denoise.ts` draws the lighthouse out of noise on a canvas. `mountMotion()` in `+layout.svelte`
runs them after every navigation, and a page change goes through the View Transitions API where the
browser has one.

Where the browser can tie an animation to the scroll, the movement is the scroll's: the rules that
open each section are drawn as far across as the section is far into the window, the marks along
the pipeline light one after another as the reader moves through them, and the header's pill takes
its glass as the page begins to move, on every page but the home one out of nothing and there from
the film's lighter glass to the page's. Without that, each of them
plays once on arrival. A row answers the pointer with a wash drawn across from the left; the corners
of the terminal frame lengthen and take the state colour while the screen is in use. The film behind
the title card and the last card plays where it stands, and the plate's sweep turns behind the
statement; each of them is a still for a visitor who has asked for less movement.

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
