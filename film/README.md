# The film system

The system that makes the site's films: it draws the software layer over the shots, joins the
parts into reels, and encodes what the site serves. It is the tools of `~/Videos/site-film/tools/`
brought into the repository and taken apart: the headless-page driver, the drawing, the ffmpeg
calls and the encoding of a part each live in one place now, and a scene is only what makes it
different from the others. The masters and the cut shots stay where they are, outside the
repository; nothing of them is copied in.

    npm run film -- <subcommand> [args]

The commands need `ffmpeg`, `ffprobe` and `/usr/sbin/chromium`, and the site's Geist Mono from
this repository's `node_modules`. They draw at 1920 by 1080 and 24 frames a second.

## The layout

- `film/film.config.json`: the paths and the design size. `footage` is the footage root outside
  the repository (`/home/seneca/Videos/site-film`); `work` is this system's scratch
  (`film/.work`, git-ignored); `media` is the folder the site's encoded files go to
  (`static/media`); `width`, `height` and `fps` are the design grid every part is drawn and
  checked against.
- `film/lib/page.mjs`: the one headless-page module, moved from the tools' `cdp.mjs`. A random
  debugging port in 20000..40000 with collision retry, a watchdog on every protocol call, and a
  scratch Chromium profile under `film/.work/cdp` for every run. Chromium is closed by its own
  pid on success and on error; nothing else is ever killed, and the dev server's ports are
  never touched.
- `film/lib/draw.page.js`: the drawing the scenes share, on one global, `window.F`. It is plain
  script; the runner inlines it as text into the page. Each helper is a move of code one of the
  old tools already had, and says which: the palette and the halo (`osd.mjs`), element creation
  (`osd.mjs`, `rts.mjs`), text with the halo (`osd.mjs`), the corner brackets and the typed ask
  (`overlay.mjs`), the chain header (`picture.mjs`, which `rts.mjs` and `map.mjs` both say they
  drew theirs after), the caption in square brackets and the foot readout (`rts.mjs`), the grain
  (`card.mjs`), and `clamp`, `lerp` and `pad2` (`osd.mjs`).
- `film/lib/ffmpeg.mjs`: every ffmpeg and ffprobe call: probing, cutting a shot from a master by
  frame range, compositing a transparent overlay onto a shot, joining parts, the site's two
  encodes, a still, a contact sheet with timecodes, a picture or a clip brought down onto a grid
  of cells (`gridFrames`), and the curve the site's tiles take their glow through (`curveTable`).
  The tools run through `spawn` with an argument array, never a shell.
- `film/lib/paths.mjs`: `resolveInput`, where a file named in a reel file or in a cue file is
  looked for.
- `film/lib/render.mjs`: the pipeline for one part. One HTML document whose single classic
  `<script>` is two texts inlined in order: `draw.page.js`, then the scene's own `scene.page.js`.
  The plan and the safe area are handed to the page over the debugging protocol, then the fonts
  are loaded, then `window.prep()` builds the DOM once, then `window.render(t)` per frame, each
  frame captured as a PNG. A frames part is encoded straight from the captures; an overlay part
  is composited onto its shot with ffmpeg, and with `keep` only the frames the scene names are
  re-rendered, so untouched frames keep their content exactly, as `overlay.mjs` worked.
- `film/scenes/<name>/`: one scene, a `scene.mjs` (node side) and a `scene.page.js` (page side).
- `film/cues/<name>/`: the scene's cue files, copied from the tools' `reel/layer-cues` or written
  new.
- `film/data/`: what more than one scene reads. It holds the coastline, Natural Earth's 1:50m
  land (`ne_50m_land.geojson`, public domain), which the chart and the scope both read. It is map
  data a scene needs, not footage, and it is read as it is, so formatting leaves it alone.
- `film/bin/film.mjs`: the one command, which `npm run film --` runs.
- `film/.work/`: rendered parts, joined reels and the Chromium scratch profiles. Git-ignored, and
  safe to empty.

## The commands

`part` renders one cue file with one scene. Without `--out` the part is named by a hash of the
cue's bytes, the scene's sources, the shot's size and mtime and the size and mtime of any file
the scene declares in `sources`, and lands in `film/.work/parts/`.

    npm run film -- part card film/cues/card/card-1.lines.json --still 1.0 card-1.png
    npm run film -- part overlay film/cues/overlay/01-ship.cues.json \
      --shot reel/clip-1/shots/01-ship.mp4 --out /tmp/ship.mp4 --keep

`--still <t> <png>` writes one frame instead of a video: for a frames scene the page frame
itself, for an overlay scene that frame composited over the shot's own frame at that time.
`--keep` asks an overlay scene which frames carry something (its `frames(plan, ctx)`) and
re-renders only those. `--frame top,bottom` is the safe area, below. A shot may be given as an
absolute path or relative to the repository root or the footage root.

`build` is the heart of the ergonomics. A reel file lists parts; each is footage with a scene
drawn over it, a full-frame scene alone, or footage alone.

    // film/reels/tests.json (a reel file is JSON, wherever you keep it)
    {
      "name": "tests",
      "frame": { "top": 140, "bottom": 150 },
      "parts": [
        { "scene": "overlay", "cue": "cues/overlay/01-ship.cues.json",
          "shot": "reel/clip-1/shots/01-ship.mp4", "keep": true },
        { "scene": "card", "cue": "cues/card/card-1.lines.json",
          "frame": { "top": 0, "bottom": 0 } },
        { "shot": "reel/air/shots/air-2-coast.mp4" }
      ]
    }

    npm run film -- build film/reels/tests.json

Each drawn part is keyed by the hash of its cue's bytes, its scene's two source files' bytes, the
shot's size and mtime, the size and mtime of the files the scene declares in `sources`, and its
safe area, and rendered into `film/.work/parts/<scene>-<key>.mp4`.
When that file is already there the part is reused, so a re-run redoes only what changed, and the
line for each part says which happened. The parts are joined into `film/.work/reels/<name>.mp4`,
encoded once, and the reel is put through `check`. Cue and shot paths are taken against the reel
file's own folder first, then the repository root, then the footage root. A part's own `frame` wins
over the reel's.

    proof: 4 parts
        1  overlay       90 frames     3.75 s  rendered
        2  card          62 frames     2.58 s  rendered
        3  card          62 frames     2.58 s  reused
        4  (footage)     90 frames     3.75 s  as-is
    proof: joined 4 parts, 304 frames, 12.67 s, 1 dissolve

A seam is a cut unless the part after it says otherwise: `"dissolve": 0.5` on a part crosses it in
over the one before it for that long, and the reel is shorter by exactly that much, so the line
after the table says how many frames were joined. A dissolve is counted in whole frames and has to
be shorter than half of either part beside it.

`--frame top,bottom` on the command sets the safe area for every part of the reel, which is how
one reel file is built twice: plain, for the review page, and framed, for the hero. The framed one
is kept under its own name, `hero-framed-140-150.mp4`, beside the plain `hero.mp4`, and is shaded
under its two bands (below).

`join` joins parts already rendered. `still` and `sheet` look at any clip: a still at a time,
scaled to a width (1440, the width the overlays are sized to read at), and a contact sheet one
still every so many seconds with timecodes on the tiles.

    npm run film -- join /tmp/reel.mp4 part1.mp4 part2.mp4
    npm run film -- still /tmp/reel.mp4 2.5 --width 960 --out /tmp/reel-2.5.png
    npm run film -- sheet /tmp/reel.mp4 --every 1.5 --out /tmp/reel-sheet.png

`check` is what a clip has to pass to be a part of a reel: 1920 by 1080, 24 frames a second,
yuv420p, exactly one video stream, no audio. It prints a table and exits non-zero naming what
failed.

    npm run film -- check film/.work/reels/tests.mp4

`encode` makes the site's two wide files from a master, the pair of commands in the site README's
"The video files": AV1 with libsvtav1 preset 6 and H.264 with libx264 preset slow, both
yuv420p, faststart, no sound, into `static/media/<name>.av1.mp4` and `<name>.mp4`. With `--tall`
the two are named as the site names a phone's own framing of a take,
`<name>.av1-tall.mp4` and `<name>-tall.mp4`.

    npm run film -- encode master.mp4 plant-three-ways 42 28
    npm run film -- encode tall-master.mp4 hero-reel 48 30 --tall

## The scene contract

A scene is a folder `film/scenes/<name>/` with two files, and nothing else is required of it.

`scene.mjs` (node side, ES module) exports four things, and may export a fifth:

- `name`: the scene's name, the folder's.
- `mode`: `'frames'` when the scene owns the whole frame (pictures, cards), `'overlay'` when it
  draws over a shot with transparency, or `'auto'` for a scene that can do either (the operating
  picture is one): with a shot it is an overlay, without one it owns the frame. The page is told
  which it is in `F.mode`.
- `parse(scenario, ctx)` receives the cue file's parsed JSON and the context, validates every
  value, and returns the plan the page will draw from. A malformed value is thrown as an Error
  naming it and its key, in the old tool's own words; unknown keys are named too. A scene may
  also gather non-fatal remarks in `plan.notes`, which the runner prints as `<name>: note: ...`.
  It may be async: a scene that reads a file returns a promise, and the runner awaits either.
- `frames(plan, ctx)` returns `null` when every frame carries something, or the list of frame
  indices that do (for `--keep` on an overlay scene).
- `sources(scenario, ctx)`, only for a scene that reads files of its own besides its cue and its
  shot (the tile scene reads a picture or a clip): the list of them. Each one's size and mtime
  goes into the part's key, so a file that is made again is drawn again.

A file named inside a cue file is found with `resolveInput` from `film/lib/paths.mjs`, as the
scene gives it, then under the repository root, then under the footage root.

`ctx` carries `fps`, `width` and `height`, the shot's `frames` when there is a shot (the scene's
clip end is then `ctx.frames / ctx.fps`), and `cue`, the cue file's path as it was given, so
validation messages can name it the way the old tools did.

`scene.page.js` (page side, plain script, no imports) defines two globals:

- `window.prep()` runs once, after the fonts are loaded and after `F.plan` and `F.frame` are set.
  It builds the DOM once from `F.plan`, injects its own stylesheet, and measures whatever needs
  the real font (label heights, panel sizes). It returns `true`.
- `window.render(t)` is a pure function of time: it touches styles, attributes and text only,
  never structure, and no CSS animation runs anywhere. Any frame is reproducible from its own
  time, so a still is exact.

The runner's page is one classic `<script>` of two texts inlined in order, `film/lib/draw.page.js`
and the scene's `scene.page.js`. The page gets `F.plan` (the plan `parse` returned), `F.frame`
(the safe area) and `F.mode` (`'frames'` or `'overlay'`) through the debugging protocol before
prep, so a scene's page code is a
plain file, not a template, and never needs regeneration.

## The safe area

A reel can play full-bleed behind the site's own chrome: a glass pill across the top, small
controls at the foot. `F.frame = { top, bottom }` describes the content box of the frame: `y`
runs from `F.frame.top` to `H - F.frame.bottom`. It is 0 and 0 unless the command or the reel
file says otherwise, and at 0 and 0 every scene draws exactly what the old tool drew.

What moves, and what does not:

- The three shared pieces of furniture, the ones every drawn screen has, move into the box: the
  caption in square brackets and the chain header draw at their old y plus `F.frame.top`, the
  foot readout at its old y minus `F.frame.bottom`. They read `F.frame` when they are built, in
  prep.
- A scene that lays out a whole screen (a chart, a plate, a table) draws inside that box, and
  sizes or fits its content to it: it reads `F.frame.top` and `F.frame.bottom` itself in prep.
- The site puts one thing of its own inside the frame: on viewports from 1360 px wide, a small
  readout, `TOP` and a timecode in lime, turned on its side at the film's left edge, 20 to 53 px
  from it and centred on the film's height. A screen laid out under a safe area keeps the frame's
  left 96 px clear round the middle of its height (470 to 610 of 1080); the chart's latitude
  labels sat under it at the frame's edge before they moved inside the chart.
- A scene that annotates footage keeps its marks on the real objects: brackets, tracks, labels
  and corner telemetry do NOT move, so a scene meant for a framed reel keeps its own marks clear
  of the top and bottom bands by itself. The reel's cut shots are framed so the action sits
  inside the box.

A reel built with a safe area, by the command or by its own `frame`, is also shaded under its two
bands at the join: ink across the top, a little over half under the header and out again 160 px
below where the furniture stands, and ink at the foot, coming in 110 px above the readout to a
little under three quarters at the last row. On the page the film runs under the header and the
links with no card over it, and a header drawn in white and grey has to read over any frame. The
strengths are `BAND_TOP` and `BAND_FOOT` in `film/lib/ffmpeg.mjs`; a plain build is not touched.

## The drawing rules

Every scene keeps the site's language:

- Ink `#050506`, paper `#ffffff`, lime `#dff140` for state only (never a heading, never a body of
  text), muted `#8b9099`, hairline `#26292e`. They are `F.INK`, `F.PAPER`, `F.LIME`, `F.MUTED`
  and `F.LINE`.
- Type is Geist Mono, weight 500, upper case with a tenth or a twelfth of an em of tracking. The
  runner declares the site's own variable font from `node_modules` as `F.FONT`; a scene's CSS
  names it through `F.FONT` too. Nothing is set below 26 px on the 1080 design grid: the frame is
  shown about 1440 px wide on the page, and the first cut's 17 px names were too small to read
  there.
- Text over footage is white with the site's dark halo (`F.HALO`, the dial's text-shadow). On the
  ink ground the halo is not needed; the shared furniture keeps it anyway, so it reads on both.
- Corner brackets are 3 px, their arms a twelfth of the shorter side of the box clamped between
  22 and 48, and a lock-on eases out from a 1.5x rectangle over 0.25 s with opacity riding 0.55
  to 1 (`F.brackets`, `overlay.mjs`'s own numbers). The typed ask waits 0.7 s, types at 28
  characters a second, and brings its result line in lime (`F.ask`).
- The frame is 1920 by 1080 and the overlays are sized to read at 1440 wide.

## The scenes

### card: the terminal cards (ported from `overlay/card.mjs`)

A full-frame terminal card on the site's ink with its faint grain, where lines appear at given
times, typed character by character when asked. The cue file is the list `card.mjs` took:

    [
      { "at": 0.25, "text": "cargo test --workspace --locked", "prompt": true, "type": true },
      { "at": 1.75, "text": "1366 passed · 0 failed", "lime": true },
      { "at": 2.05, "text": "refinery · counted 10 December 2026", "dim": true }
    ]

`prompt` draws the lime `$ `, `type` types the line at 28 characters a second, `dim` and `lime`
are its colour. The card runs `card.mjs`'s 2.6 s at 26 px. A cue file may instead be an object
`{ "lines": [...], "seconds": 2.6, "font": 26 }` that sets the length and the type size, which
the old tool took as flags. The figures in the two cards come from `src/lib/refinery.ts` in the
site, counted 10 December 2026. `card.mjs` had no unknown-key check on a line's keys, and the
scene keeps that.

### overlay: brackets, labels, asks (ported from `overlay/overlay.mjs`)

Thin lime corner brackets that lock onto a box, a mono label above the box, and an ask
(`run? [y/N] y` typed, then a result line), over footage that is 1920 by 1080. The cue file is
the list `overlay.mjs` took:

    [
      { "from": 0.3, "to": 3.7, "box": [0.27, 0.19, 0.50, 0.67],
        "label": "sense · vessel · track a01",
        "ask": { "at": 1.0, "answer": "y", "result": "lowering" } }
    ]

`box` is x, y, width and height as fractions of the frame. `ask` is optional. Labels are
upper-cased by the page; the middot is the separator the site uses. A bracket may have no name,
`"label": ""`: the corners alone, for footage that names the thing itself (the real terminal,
where the ask is written on the screen). Times past the shot's end are clamped, not errors; a cue
entirely past the end is dropped with a note. With `--keep`, only the frames a cue is on, plus
its exit fade, are re-rendered.

A box that has to follow something across the frame is given as keyframes instead, two or more
`[t, x, y, w, h]` with `t` in seconds of the shot and rising:

    [{ "from": 0.3, "to": 3.6, "label": "verify · swarm · 19 in formation",
       "box": [[0.0, 0.125, 0.385, 0.740, 0.325], [1.25, 0.113, 0.380, 0.785, 0.345],
               [2.5, 0.096, 0.365, 0.818, 0.348], [3.708, 0.120, 0.347, 0.834, 0.350]] }]

The bracket travels between them in a straight line, holding the first box until its time and the
last one after, and its label and ask travel with it. `overlay.mjs` had only the fixed box, and a
fixed box still draws exactly what it drew (all 81 frames of the ship cue are byte-identical
after the keyframes were added).

The cues under `film/cues/overlay/` are the first and second rounds': the ship, the port, the
welding arm and the four-legged welder, the fabrication hall, the server hall, the radar dome and
the hangar. With them are the real terminal's own cue, and the three written for the fourth clip:
the radar dish on the headland, the drone formation (the one moving box) and the shore at sunrise.

### tile: the 8-bit flash

One of the site's chain tiles full frame on the ink: the flash that opens a chapter of a reel.
The chain header sits over it with the chapter's step lit, the cue's line sits under it, and the
tile takes the largest whole number of pixels a cell can be in what the safe area leaves (9 at
`--frame 0,0`, 6 at `140,150`). The cue file is an object:

    {
      "seconds": 2.5, "step": 3,
      "caption": "verify · the swarm circles the stack",
      "clip": "reel/tiles/verify/happyhorse-swarm-1214x758.mp4"
    }

- `still` (a picture) or `clip` (a video) is the tile, and exactly one of them.
- A `clip` was animated from the tile's own master by a video model, image to video. The node
  side brings every frame down onto the tile's grid of cells (`gridFrames`, each cell the average
  of the pixels over it), and that is what makes it the site's tile again: the model softens the
  grid while anything moves, and the grid takes that out. `from` is seconds into the clip, and
  with a clip `seconds` defaults to what is left of it. With a still `seconds` has to be given.
- `chain` is the steps of the header (the site's four unless set) and `step` the index of the one
  lit: the steps before it are white and the ones after it muted.
- `caption` is the line under the tile, `readout` the foot readout as `rts` has it
  (`{ "left": [["units", "12"]], "task": [40, 100] }`), and `grid` the cell count, `[160, 100]`
  unless set.

The page draws the cells as hard blocks, then the glow the site's tiles carry: each cell through
the curve `make-strip.py` gave them (`curveTable` asks ffmpeg for that same spline), a gaussian
blur of the same width in cells (1.125), screened over the blocks at the same opacity (0.6). The
grain lies under the tile, so the tile is as clean on the ink as it is on the site.

The masters of the four tiles and their four clips are under `reel/tiles/` in the footage root,
one folder per tile holding its clip and the prompt it was sent with, and `how-it-was-made.txt`
there says how each was made. All four cues under `film/cues/tile/` play their clip for 2.5
seconds; `still` is still what a tile without a clip takes, its own master.

### osd: the drone camera's own display (ported from `osd/osd.mjs`)

A drone camera's own display over a shot: corner brackets on the frame's edges, a centre
reticle, a caption in square brackets, telemetry in the four corners with a counting timecode, and
one lime track that locks onto a box. The cue file is the osd object `osd.mjs` took:

    { "caption": "[ UAS 2 ]", "from": 0, "to": 3.75, "corners": true, "reticle": true,
      "telemetry": { "alt": [1200, 1196], "gs": [96, 96], "hdg": [250, 252], "gimbal": [-54, -55],
                     "lat": [51.6, 51.62], "lon": [2.4, 2.43], "timecode": "14:02:11:00" },
      "track": { "from": 0.3, "to": 3.7, "box": [0.443, 0.365, 0.078, 0.08],
                 "label": "A01 · vessel", "range": [4.9, 4.1] } }

Everything but `from` and `to` is optional: a shot with a caption and corners alone is a feed
that tracks nothing (the flight along the terminal). Telemetry values are `[from, to]`,
interpolated across the display; the timecode counts on from where it starts, on the shot's own
frame rate. The track's box is x, y, width and height as fractions of the frame and does not
move, so place it over a vehicle that holds its place in the frame; its label reads
`label · range KM` with the range eased from `[start, end]` while the track holds. Validation is
`osd.mjs`'s, message for message, unknown keys named; with `--keep` only the frames the display
is on are re-rendered.

Under a safe area the caption, the top telemetry and the top brackets move down by `top`, and
the bottom brackets move up by `bottom`; the reticle and the track stay on the world. The two
telemetry blocks at the foot stay at the frame's own foot: raised by `bottom` they stood on the
page's facts line while the title card is up, and at the foot they are below the page's links,
the one place there that is free. The timecode steps 120 px left of the page's round control in
that corner. The cues under `film/cues/osd/` are the two rounds': the flight along the terminal,
the coast, the ship, and the interchange at night. The port was verified on the flight and the
interchange: all 90 frames of each are byte-identical to the old tool's captures.

### trace: agents at work (new)

A trace strip on the site's ink with the card's grain: a row per agent on one time axis (a tick
every half second, the numbers in mono, a playhead travelling with the time), each step a bar
that grows from its start to its end, running in lime with a faint lime fill, finished as a
muted outline. The first agent in the cue is the orchestrator: when its plan step ends, thin
lime connectors run from the end of that bar down to the first bar of each agent, and the
agents' first bars begin as each connector lands. An ask waits hollow, its label broken to two
lines in the bar, a block cursor blinking until the cue's `answerAt` types the answer in (`y`
in lime, `n` in muted); an ask answered `n` is struck through and reads as denied, never as
done. Under the diagram is a small square per step in a row per agent, each sitting at the
moment its step finishes and lighting in lime then; a denied ask's square goes muted.

The furniture is the library's: the caption in square brackets, the chain header lighting as its
phases run, and the foot readout, whose counts and its TASK figure are derived from the cue,
never typed into it. The cue is one object: `seconds`, `caption`, `chain`, `phases` (when each
chain step lights) and `agents`, each with `name` and `steps` of `{ kind, label, from, to }`, an
ask adding `answer` and `answerAt`, a tick being a moment, its `from` and `to` equal. A malformed
value is thrown naming it and its key; a step that starts before the one it depends on is an
error; and a label that would touch another label, cross another bar of its lane, or run past the
content box stops the render naming the time and the two things, a check that needs the real
font and so lives in the page.

    npm run film -- part trace film/cues/trace/fan-out.json --still 1.9 /tmp/trace-1.9.png

The one cue, `fan-out.json`, is the story the site tells of a fan-out: an orchestrator reads and
plans, three agents take a layer each in a worktree of their own, one asks before it runs the
tests and is allowed, one asks before it pushes and is refused, and all three report. The
numbers on it are illustrative.

### scope: the radar's own display (new)

The chart's other half: the same North Sea picture seen from the radar itself, one round plan
position indicator on the site's ink, sized to the content box (its diameter the largest that
fits with a 96 px margin), so the safe area moves it like the furniture. Range rings at a quarter,
half, three quarters and the full range, each labelled with its kilometres just inside the ring on
the upward vertical; bearing ticks on the rim every 10 degrees, longer every 30, with N, E, S and
W taking the cardinals. A lime trace turns once every `sweep` seconds, its afterglow fading
behind it over a third of a turn; the coast inside range is clutter, the land polygons drawn as a
faint speckled band clipped to the disc (Natural Earth 1:50m, the one copy in `film/data/`,
clipped and simplified in kilometres about the site by the node side). The chart's ten tracks are
blips with three faded history dots behind them along their courses, and each flares when the
trace passes its bearing, decaying over about 1.2 seconds. A03 is the target: a brighter blip in
a small lime lock bracket that refreshes when the trace comes round to it, with its name and
whole-kilometre range on one line beside it. The radar is a small mark at the centre; sites carry
their kind's mark, and a site with a `labelOffset` gets its name on a hairline leader (E1's name
stands up-left of its square: the corner is crowded). The cue:

    {
      "seconds": 3.75, "range": 340, "sweep": 4, "traceStart": 200.578,
      "t0": 3.75, "course": 5.5, "task": [40, 46], "target": "A03",
      "tracks": [ { "id": "A03", "kind": "ship", "from": [1.5, 53.05], "to": [3.25, 52.3] }, ... ],
      "sites":  [ { "id": "E1", "kind": "escort", "at": [3.6, 52.15], "labelOffset": [-37, -138] },
                  ... ]
    }

`traceStart` is the bearing the trace stands at when the clip opens, clockwise from north: the
chart locked A03 at its 3.0 seconds and the reel cut 0.75 seconds later, so the scope opens 67.5
degrees past A03's bearing and passes it again at its own 3.2. `t0` is how far into their courses
the tracks were at the cut and `course` is that length (the chart's own easing carries over, so
the handoff is continuous); a track whose course is done holds its end point. In this cue PORT and
YARD lie beyond the range ring and A01 and A08 never come within range, so the disc holds them
out, and the scene says so in a note. Every frame is checked like the chart's: a label that
touches another label, or covers a mark that is not its own, or a label whose ink leaves the
disc, stops the render naming the time and the two things; a static label also has to stay clear
of the whole sweep before prep accepts it, which is why the 85 KM ring label stands a little west
of the vertical (A07 works up that column).

    npm run film -- part scope film/cues/scope/north-sea.json --still 3.25 /tmp/scope-3.25.png

Framed, the top 140 and the bottom 150 pixels of every frame hold nothing but the grain (counted:
no pixel over 18 of 255 in either band).

### rts: the strategy view (ported from `rts/rts.mjs`)

A command view in the manner of a strategy game: lock frames with names on the units, dotted
routes that draw themselves on and fade to the dim grey, a selection marquee, an ask (`run? [y/N]
y` typed, then a result line), a command bar, a trace strip of steps per unit, the foot readout,
the caption and the chain header. `yard.json` draws a whole yard of its own on the ink (a faint
grid, a boundary with gaps where the roads cross it, gates, container blocks, a hatched hold
zone); without a `yard` only the marks are drawn, over footage. `mode` is `auto`: with a shot the
scene is an overlay, without one it owns the frame, so the reel's cue files need no change.

The cue file is the scenario `rts.mjs` took: `seconds`, `caption`, `chain {steps, at}`, `yard`
(optional: `rect`, `gridPx`, `roadPx`, `roads`, `gates`, `blocks`, `hold`), `units`, `selection
{units, marquee, lock}`, `routes [{id, points, draw, fadeAt}]`, `ask {at, anchor, place, query,
keys, answer, result}`, `commandBar {items, current}`, `trace {x, y, width, order, rows}`,
`readout {units, held, task}`. A unit is `id`, `kind` (`truck` or `drone`) and one source of
position: `at: [x, y]`, or `path`, two or more `[t, x, y]` keyframes with the position a straight
interpolation between them. `glyph: "none"` leaves the vehicle undrawn, so nothing covers the real
one. `lockBox` is `[w, h]` in pixels, or three or more `[t, w, h]` keyframes when the vehicle grows
on screen. `ask.anchor` is a point or the id of a unit, and `ask.place` is right (the default),
left, above or below; the panel is kept inside the frame.

    npm run film -- part rts film/cues/rts/air-3-rail-yard.rts.json \
      --shot reel/air/shots/air-3-rail-yard.mp4 --out /tmp/yard.mp4
    npm run film -- part rts film/cues/rts/yard.json --still 2.5 /tmp/yard.png

Under a safe area the furniture moves into the content box: the caption and the chain header take
their old y plus `F.frame.top`, the command bar and the foot readout move up by `F.frame.bottom`,
and the trace strip's `y` is laid out inside the box when the scene owns the frame, or moves down
by `F.frame.top` over footage. In the frames mode the whole yard is laid out inside the box. Over
footage the marks stay on the real objects. At 0,0 every position is `rts.mjs`'s own: the port's
kept captures are byte-identical to the old tool's, 89 and 87 frames of the two reel cues and 90
of the yard, and the scene renders the same file twice.

One thing the port keeps and does not use: `rts.mjs`'s footage furniture (a halo and a panel) is
gated on a test its own loader makes false, so it never fired there either; reel D shows the bare
furniture, and so does the scene.

### picture: the operating picture (ported from `picture/picture.mjs`)

The site's plate drawn the way the site draws it (the contour family, the tick ruler, the dashed
cross and the sweep) with tracks converging on a target, the sensors and effectors around them,
links between them, an ask on an effector, the readout along the foot, the chain header and a
trace strip. `mode` is `auto`: with a shot the scene is an overlay whose page is transparent where
nothing is drawn, and the runner composites it onto the footage; without one it owns the frame on
the ink, with the SVG turbulence grain `picture.mjs` drew over its full-frame pictures.

The cue file is the scenario `picture.mjs` took, key for key: `seconds`, `caption`, `target {at,
label, id}`, `tracks [{id, from, to, start, end}]`, `sensors [{id, at}]`, `effectors [{id, at,
ask}]`, `links [{from, to, at}]`, `readout {tracks, sensors, effectors, task}`, `chain {steps,
at}`, `trace {x, y, width, order, rows}`, `labels` (`each` or `collapse`), `collapseRadius`,
`plate` (`full`, `ring` or `none`), `sweep`, `marksOpacity`. Points are fractions of the plate's
box and times are seconds inside the clip; every malformed value is named in an error, in
`picture.mjs`'s own words.

    npm run film -- part picture film/cues/picture/interlude.picture.json
    npm run film -- part picture film/cues/picture/05-warehouse.picture.json \
      --shot reel/swarm/shots/05-warehouse.mp4 --out /tmp/warehouse.mp4

Under a safe area the plate's box is centred between the top and bottom bands and scaled to fit,
the tick ruler and the sweep going with it; the caption and the chain header move down by the top
band, the readout and the trace strip move up by the bottom one. At 0,0 nothing differs from the
old tool. The library's muted grey is a shade off the old tool's (`#8b9099` against `#8a8f98`),
so the scene keeps the old one wherever `picture.mjs` used it.

The ring alone on the ink (`interlude.picture.json`, the picture he liked in reel D) renders the
same file twice. Over footage the headless rasterizer leaves a little antialiasing dust on the
thin strokes that differs from run to run: two renders of the warehouse differ in 43 pixels of 90
frames, none by more than a quarter, and `picture.mjs` itself differs from itself the same way.
Nothing in the drawing was weakened to chase it.

### plan: the plan as a table (new)

The plan chapter's screen: a terminal on the ink where `refinery plan --tracks north-sea` lists
the tracks as a table (`ID KIND COURSE ETA STATUS`, one of them `of interest` in lime), then the
route (`A03 · meet by E1 · 28 km to intercept`), the steps and the asks, the typed `run? [y/N] y`
and the answer in lime, `plan accepted · 4 steps · 1 ask`, under the chain header with PLAN lit
and the foot readout counting.

The cue file: `seconds`, `caption`, `chain {steps, at}`, `readout {left, task}` (the foot's
counters and the range the task count runs between), `command` (the line typed at the prompt),
`lanes` (the tracks: `id`, `kind`, `from`, `to`, `lane`, `eta`, `status`), `target` (the id of the
track of interest), `effector {id, at}`, `route {verb, asks}`, `steps` (the plan's steps, named),
`ask {at, answer, result}` and `at`, the times each piece appears at (`prompt`, `table`, `rowGap`,
`route`, `routeGap`).

    npm run film -- part plan film/cues/plan/north-sea.json --still 3.6 /tmp/plan-3.6.png

Under a safe area the prompt, the table and the lines under it are laid out inside the content
box, between the chain header and the foot readout. The figures on the screen are illustrative,
like the numbers on every drawn screen. The scene renders the same file twice.

### map: the chart of a coast (ported from `map/map.mjs`, with its coastline loader)

A radar's chart of a coast on the site's ink: a real coastline as line art (the one copy of
Natural Earth's 1:50m land in `film/data/`), a graticule, sites, a hatched area, a sweep about the
radar site, ship and air tracks with their names, a target in a lime frame with its range, an
effector with its typed ask, the chain header and the foot readout. The projection is the old
tool's: one factor for the whole window, true at the middle latitude. Every frame is checked, as
`map.mjs` checked its own: two labels that touch, or a label over a mark that is not its own, stop
the render and name the pair.

    npm run film -- part map film/cues/map/coast.json --still 1.5 coast.png

The cue's keys are the old tool's: `seconds`, `window {lon, lat}`, `caption`,
`graticule {step}`, `sites [{id, at, kind, labelDx, labelDy}]`, `areas [{label, box}]`,
`sweep {site, radius, period}`, `tracks [{id, kind, from, to, start, end}]`,
`target {track, at, range, label}`, `effectors [{id, at, labelDx, labelDy, ask}]`,
`chain {steps, at}`, `readout {tracks, sensors, effectors, task}`, `labels` (`each` or
`collapse`) and `collapseRadius`. Five keys are the port's own, every default the old pixels:

- `land {fill, stroke}` fills the land so the sea reads as sea, holes honoured: a lake stays
  sea-coloured.
- `range {site, km}` draws the ring of the radar's reach at low opacity, its figure seated on the
  ring where nothing else is.
- `lanes [{points, label}]` draws the shipping lanes as dotted lines, the label seated on the
  longest segment.
- `sweep.start` sets the bearing, clockwise from north, that the sweep turns from. With it,
  `target.at` may be left out: the lock then falls where the sweep passes the target. A
  `target.at` given without a `sweep.start` makes the start bearing follow the lock on a cue that
  has one of the port's keys; an old scenario keeps the old phase and gets the pass time as a
  note.
- `fit` fits the whole window inside the chart's box under a safe area.

With none of the five present the chart is the old tool's, frame for frame: the 90 frames of the
coast cue are byte-identical to the old tool's captures. `film/cues/map/coast.json` is the old
cue with one change, E1's label moved up and left so it clears the target's label in the framed
build; `north-sea.json` is the chart of the whole basin, with land, the ring, the lanes and
`fit`, that the sense chapter opens on.

The safe area: the chart's box is the rectangle between the header rule and the foot rule, both
moved by `F.frame`, and the projection is computed from that box. At a safe area of 0 and 0 the
box is the old chart area and the scene draws exactly what the old tool drew, byte for byte ("How
a port is verified"). With `fit`, under a safe area, the one factor is instead the largest that
lets the whole window into the box, true at the middle latitude, so the window stands as a panel
with the frame's width to spare on either side. The land rings arrive clipped to the window, and
their straight closing edges lie on its boundary: under a safe area the land and the coast are
clipped once more, to the window's rectangle inset a pixel and a half, or the coast stroke would
draw those edges as bright lines through land that merely runs off the chart (through Ireland,
at the window's west edge). The latitude labels sit 96 px from the frame's left edge, clear of
the site's own readout ("The safe area"), and the graticule's labels take the map labels' ink
halo, so the type holds where land outlines run under it. A graticule label that the squeeze
would stand on a mark, a label or a resting dot is dropped; at 0 and 0 nothing collides and
nothing is dropped. The three changes hang on the safe area alone, so a cue without `fit` under
a safe area gets them too.

## The reels

`film/reels/` holds the reel files. `hero.json` is the cut the home page opens on, 83.4 seconds in
23 parts, in the order of the chain. Each chapter opens straight into its picture: the flight along
the terminal and the ship; the sense chapter (the chart of the whole basin, the radar dish, the
radar scope, the coast feed, the chart of the coast); the plan chapter (the plan as a table, the
rail yard, the port from above); the effect chapter (the welding hall, the four-legged welder, the
real terminal); the verify chapter (the drone formation, the operating picture, the picture over
the warehouse robots, the trace); and the close (the radar dome, the hangar, the bench card, the
plant at dawn, the sunrise).

One 8-bit tile is in it, the animated swarm tile, and only as a transition: it crosses in over the
real terminal and out into the drone formation, `"dissolve": 0.5` at each seam, so the reel is
1.5 seconds longer than the cut without it. The owner chose this cut on 2026-12-15, for the
variety the tile gives and for that transition; a still tile hard-cut into every chapter, in the
first cut, broke the flow for him. Two more seams dissolve the same half second, his choice the
same evening after watching two and three more on the review page: the ship into the chart, where
the title card has just stepped aside, and the bench card into the plant at night. With the tile's
two that is three dissolve moments across the reel, one to a third of it. His word on the number
was that the rarity is what makes it pop, and he did not take the cut with one more, the ring
picture into the picture over the warehouse robots, which lands six seconds after the tile goes
out. `hero-no-tile.json` is the same cut with the tile left out, 81.9 seconds in 22 parts.

`phone.json` is the footage alone, eight shots whose centre holds in a tall frame, since the
screens drawn over the wide reel would be cut to nothing in a tall one.

The home page's four files are made from the two builds:

    npm run film -- build film/reels/hero.json
    npm run film -- build film/reels/hero.json --frame 140,150
    npm run film -- encode film/.work/reels/hero-framed-140-150.mp4 hero-reel 42 28
    npm run film -- build film/reels/phone.json
    ffmpeg -i film/.work/reels/phone.mp4 -vf crop=608:1080:656:0,scale=810:1440:flags=lanczos \
      -c:v libx264 -crf 0 -an phone-tall.mp4
    npm run film -- encode phone-tall.mp4 hero-reel 48 30 --tall

The plain build is for the review page and for looking at the whole cut; the framed build is the
one the site serves. The title card stands over the first two shots and steps aside at 6.3
seconds, gone at 6.8 (`heroCard` in `src/lib/media.ts`), a beat before the chart begins to cross
in at 7.0, and nothing that has to be read is drawn in the first two shots beyond what the card's
shade covers.

## Where the footage lives

The masters and the cut shots are outside the repository, under `film.config.json`'s `footage`
root, `/home/seneca/Videos/site-film`, and must never be copied into the repository. The second
round's cut shots are in `reel/air/shots/` and `reel/ground/shots/` there; the first round's were
cut from `reel/clip-1/clean-lossless.mkv` by frames, the way `reel/clip-1/how-it-was-made.txt`
records, which is what `cutShot` in `film/lib/ffmpeg.mjs` does (trim by frame range, scale to
1920 by 1080 with lanczos, yuv420p, libx264 crf 10, no sound). A shot is named to a command as an
absolute path, or relative to the repository root or the footage root.

The real terminal the `terminal` cues were drawn over is the site's own recording,
`static/media/refinery-demo.mp4` (2158 by 972 at 25 frames a second), scaled to 1920 by 1080.

## How a port is verified

A port is not done until it draws the old tool's pixels. Both sides keep their captured page
frames, and the two sets are compared by sha256, frame for frame:

1. The old tool is run the way its README says, with its output pointed at a path that is not a
   file (a folder will do). The encode then fails after every frame is captured, and the tool
   keeps its work folder, as it does for any failure: `card.mjs` prints `(kept
/tmp/site-film-tools/card-XXXXXX for inspection)`, `overlay.mjs` the same, and the folder
   holds the captured PNGs.
2. The new scene is run with `FILM_KEEP_CAPTURES=<dir>` set, which writes the runner's captures
   there instead of a scratch folder. The captures are in the same order on both sides: capture
   j is the j-th frame the tool rendered, so old `seq-00001.png` and new `f-00001.png` are the
   same frame of the same cue over the same shot.
3. `sha256sum` both sets. Every pair must match; the stills a pair of eyes wants come from
   `part ... --still`, which composites an overlay scene's frame over the shot with the same
   two commands `osd.mjs` used.

Every ported scene has been through it, and each one's section under "The scenes" says what was
compared and how it came out. For the first two, all 62 frames of each card and all 81 and 45
overlaid frames of the ship and the terminal are byte-identical to the old tools' captures,
stills included. A scene that renders differently should be fixed until the hashes agree, not
excepted: the point of the contract is that a port is the old tool's pixels in the new pipeline.

## House rules

- Formatting and linting run over `film/` with everything else: `npx prettier --check film
package.json` and `npx eslint film`. Tabs, single quotes, semicolons, 100 columns.
- The work folder is `film/.work/`, git-ignored; empty it whenever. `CDPMJS_TRACE=<path>` makes
  `film/lib/page.mjs` log every protocol message, for a wedged render.
- No scene draws a real company's name, logo or product.
