// The pipeline for one part: a scene, a cue file, and (when the scene draws over
// footage) a shot. This is the node side of what overlay.mjs, card.mjs and the
// other tools each carried alone: build one HTML document, open it in headless
// Chromium over the debugging protocol, call window.prep() once and then
// window.render(t) per frame, capture every frame as a PNG, and hand the
// captures to ffmpeg.
//
// The page is one classic <script> made of two texts inlined in order:
// lib/draw.page.js (the shared primitives, window.F) and the scene's own
// scene.page.js. The scene's plan and the safe area are handed to the page
// through the debugging protocol before prep, so the two inlined texts never
// change and a scene's page code is a plain file, not a template.
//
// Two modes, declared by the scene:
//   frames  every captured frame is the video (full-screen pictures and cards).
//   overlay the captured frames are transparent and are composited over a shot
//           with ffmpeg; with keep, only the frames the scene names in
//           frames(plan, ctx) are re-rendered and the rest pass through, as
//           overlay.mjs rendered only the frames that carry something.
//
// Set FILM_KEEP_CAPTURES=<dir> to keep the captured page frames in that
// directory instead of a scratch folder: that is how a port is checked against
// the old tool it came from (see film/README.md, "How a port is verified").
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { dirname, join } from 'node:path';
import { loadConfig, repoRoot } from './config.mjs';
import { open } from './page.mjs';
import * as ff from './ffmpeg.mjs';

// The mono file the old tools embed as base64 (they keep the absolute path; the
// site's own node_modules is found from the repository root instead).
function monoB64() {
	const path = join(
		repoRoot(),
		'node_modules',
		'@fontsource-variable',
		'geist-mono',
		'files',
		'geist-mono-latin-wght-normal.woff2'
	);
	return readFileSync(path).toString('base64');
}

function pngSize(path) {
	// From overlay.mjs and card.mjs, which check their first capture the same way.
	const b = readFileSync(path);
	if (b.length < 24 || b.readUInt32BE(12) !== 0x49484452) throw new Error(`${path}: not a PNG`);
	return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// Contiguous runs of frame indices, for ffmpeg's enable expression. overlay.mjs
// walked its rendered flags the same way.
function runsOf(indices) {
	const runs = [];
	for (const i of indices) {
		if (runs.length && runs[runs.length - 1][1] === i - 1) runs[runs.length - 1][1] = i;
		else runs.push([i, i]);
	}
	return runs;
}

function pageHTML(width, height, drawJs, sceneJs, b64) {
	// Neither inlined text may close the script tag early.
	if (drawJs.includes('</script') || sceneJs.includes('</script')) {
		throw new Error('a page script contains "</script"; it cannot be inlined');
	}
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
@font-face {
  font-family: 'Geist Mono Variable';
  src: url(data:font/woff2;base64,${b64}) format('woff2');
  font-weight: 100 900;
  font-style: normal;
  font-display: block;
}
html, body { margin: 0; padding: 0; overflow: hidden; background: transparent; }
#stage { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; }
</style>
</head>
<body>
<div id="stage"></div>
<script>
${drawJs}
${sceneJs}
</script>
</body>
</html>`;
}

// The footage's own frame at index idx, then the overlay over it, as osd.mjs's
// compositeStill does it.
async function compositeStill(video, idx, ovPath, png) {
	const base = join(dirname(ovPath), 'still-base.png');
	await ff.ffmpeg(['-y', '-i', video, '-vf', `select=eq(n\\,${idx})`, '-frames:v', '1', base]);
	await ff.ffmpeg([
		'-y',
		'-i',
		base,
		'-i',
		ovPath,
		'-filter_complex',
		'[0:v][1:v]overlay=format=auto',
		'-frames:v',
		'1',
		png
	]);
	rmSync(base, { force: true });
}

export async function renderPart({
	scene,
	sceneDir,
	scenario,
	cue = '(cue)',
	out,
	shot,
	keep = false,
	still = null,
	frame = null
}) {
	const config = loadConfig();
	// A scene that can either own the frame or lie over footage (the operating
	// picture is one) declares "auto": overlay when a shot is given, frames when
	// none is. From here on the mode is settled, and the page is told it too.
	const mode = scene.mode === 'auto' ? (shot ? 'overlay' : 'frames') : scene.mode;
	if (mode !== 'frames' && mode !== 'overlay') {
		throw new Error(
			`the scene must declare mode "frames", "overlay" or "auto", got ${JSON.stringify(scene.mode)}`
		);
	}
	if (typeof scene.parse !== 'function' || typeof scene.frames !== 'function') {
		throw new Error('the scene must export parse(scenario, ctx) and frames(plan, ctx)');
	}

	// The context the scene validates against: the design grid when the scene
	// owns the whole frame, the shot's own numbers when it draws over footage,
	// and the cue's path, so a malformed value can be named the way the old
	// tools named it.
	let shotInfo = null;
	if (mode === 'overlay') {
		if (!shot) throw new Error('an overlay scene draws over a shot and needs --shot');
		shotInfo = await ff.probe(shot);
	}
	const ctx = shotInfo
		? {
				fps: shotInfo.fps,
				width: shotInfo.width,
				height: shotInfo.height,
				frames: shotInfo.frames,
				cue
			}
		: { fps: config.fps, width: config.width, height: config.height, cue };
	if (still && (!Number.isFinite(Number(still[0])) || Number(still[0]) < 0)) {
		throw new Error(
			`--still: time must be a number of seconds, 0 or more, got ${JSON.stringify(still[0])}`
		);
	}

	// parse may be async (the tile scene reads a picture or a clip); awaiting a
	// plain value costs nothing, so scenes that return one are unaffected.
	const plan = await scene.parse(scenario, ctx);
	if (plan.notes) for (const n of plan.notes) console.log(`${scene.name}: note: ${n}`);

	// Which frames get captured. A frames scene owns every frame of its own
	// seconds; an overlay scene spans the shot, and with keep only the frames
	// the scene names are re-rendered.
	let total;
	let indices;
	if (mode === 'frames') {
		if (shot) throw new Error('a frames scene draws its own full frame and takes no --shot');
		if (!Number.isFinite(plan.seconds) || plan.seconds <= 0) {
			throw new Error('the scene\'s plan must carry a positive "seconds"');
		}
		total = Math.max(1, Math.round(plan.seconds * ctx.fps));
		indices = Array.from({ length: total }, (unused, i) => i);
	} else {
		total = shotInfo.frames;
		let named = null;
		if (keep) {
			named = await scene.frames(plan, ctx);
			if (named !== null && !Array.isArray(named)) {
				throw new Error('frames(plan, ctx) must return null or a list of frame indices');
			}
		}
		indices = named
			? [...new Set(named)]
					.filter((i) => Number.isInteger(i) && i >= 0 && i < total)
					.sort((a, b) => a - b)
			: Array.from({ length: total }, (unused, i) => i);
	}
	const fps = ctx.fps;

	const t0 = Date.now();
	// The work folder exists from here on: this part's captures, and the
	// headless Chromium profile page.mjs keeps under it, both live there.
	mkdirSync(config.work, { recursive: true });
	const work = mkdtempSync(join(config.work, 'part-'));
	// The captures are the scene's page frames, in capture order. With
	// FILM_KEEP_CAPTURES they are written where a check can compare them, and
	// kept.
	const captureDir = process.env.FILM_KEEP_CAPTURES;
	const framesDir = captureDir ?? join(work, 'frames');
	if (captureDir) rmSync(framesDir, { recursive: true, force: true });
	mkdirSync(framesDir, { recursive: true });

	let page;
	try {
		const drawJs = readFileSync(join(repoRoot(), 'film', 'lib', 'draw.page.js'), 'utf8');
		const sceneJs = readFileSync(join(sceneDir, 'scene.page.js'), 'utf8');
		const html = join(work, 'page.html');
		writeFileSync(html, pageHTML(ctx.width, ctx.height, drawJs, sceneJs, monoB64()));
		page = await open(`file://${html}`, {
			width: ctx.width,
			height: ctx.height,
			dpr: 1,
			tmp: config.work
		});

		// An overlay page must be transparent where nothing is drawn, so the
		// footage shows through untouched when ffmpeg composites the sequence.
		if (mode === 'overlay') {
			await page.call('Emulation.setDefaultBackgroundColorOverride', {
				color: { r: 0, g: 0, b: 0, a: 0 }
			});
		}
		// The plan and the safe area, then the fonts, then prep. The scene builds
		// its DOM in prep, so label heights are measured with the real font, as
		// osd.mjs measured its track label.
		await page.evaluate(
			`window.F.plan = ${JSON.stringify(plan)}; window.F.frame = { top: ${frame?.top ?? 0}, bottom: ${frame?.bottom ?? 0} }; window.F.mode = ${JSON.stringify(mode)}; true`
		);
		await page.evaluate(
			`document.fonts.load("500 26px 'Geist Mono Variable'").then(function () { return document.fonts.ready; })`
		);
		await page.evaluate('window.prep()');

		const files = [];
		for (let k = 0; k < indices.length; k++) {
			const f = join(framesDir, `f-${String(k + 1).padStart(5, '0')}.png`);
			await page.evaluate(`window.render(${(indices[k] / fps).toFixed(8)})`);
			await page.shot(f);
			if (k === 0) {
				const size = pngSize(f);
				if (size.w !== ctx.width || size.h !== ctx.height) {
					throw new Error(`captured ${size.w}x${size.h}, expected ${ctx.width}x${ctx.height}`);
				}
			}
			files.push(f);
		}

		mkdirSync(dirname(out), { recursive: true });
		if (still) {
			// One frame, as a PNG. An overlay scene's still is composited over the
			// shot's own frame at that time, as osd.mjs's --still does it.
			const t = Number(still[0]);
			const png = still[1];
			mkdirSync(dirname(png), { recursive: true });
			if (mode === 'frames') {
				await page.evaluate(`window.render(${t.toFixed(8)})`);
				await page.shot(png);
			} else {
				const idx = Math.min(Math.round(t * fps), total - 1);
				const ov = join(work, 'overlay.png');
				await page.evaluate(`window.render(${(idx / fps).toFixed(8)})`);
				await page.shot(ov);
				await compositeStill(shot, idx, ov, png);
			}
			return {
				out: png,
				still: true,
				frame: mode === 'overlay' ? Math.min(Math.round(t * fps), total - 1) : null,
				total,
				seconds: total / fps,
				rendered: indices.length
			};
		}

		if (mode === 'frames') {
			await ff.encodeFrames({ dir: framesDir, frames: total, fps, out });
		} else if (indices.length === 0) {
			await ff.encodePlain({ video: shot, out });
		} else {
			await ff.compositeOverlay({
				video: shot,
				seqDir: framesDir,
				out,
				first: indices[0],
				runs: runsOf(indices),
				fps,
				frames: total
			});
		}
		const secs = ((Date.now() - t0) / 1000).toFixed(1);
		return {
			out,
			still: false,
			frames: mode === 'overlay' ? indices.length : total,
			total,
			seconds: total / fps,
			fps,
			rendered: indices.length,
			secs
		};
	} finally {
		if (page) await page.close();
		// The captures live in the work folder, or in the directory
		// FILM_KEEP_CAPTURES named, which is left as it is.
		rmSync(work, { recursive: true, force: true });
	}
}
