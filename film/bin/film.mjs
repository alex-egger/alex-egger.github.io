#!/usr/bin/env node
// film.mjs: the one command for the film system, run as `npm run film -- <subcommand>`.
// It renders single parts, builds a reel out of a parts list, joins and inspects
// clips, and makes the site's two encodes. What it does not do: it never touches
// anything outside the repository's film/ folder and the configured media folder,
// and it starts no servers.
//
//   npm run film -- part <scene> <cue.json> [--shot <video>] [--out <mp4>] [--keep]
//                      [--still <t> <png>] [--frame top,bottom]
//   npm run film -- build <reel.json> [--frame top,bottom]
//   npm run film -- join <out.mp4> <part.mp4>...
//   npm run film -- still <clip> <t> [--width 1440] [--out <png>]
//   npm run film -- sheet <clip> [--every 1.5] [--out <png>]
//   npm run film -- check <clip>...
//   npm run film -- encode <master> <name> <crf-av1> <crf-h264> [--tall]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, repoRoot } from '../lib/config.mjs';
import * as ff from '../lib/ffmpeg.mjs';
import { resolveInput } from '../lib/paths.mjs';
import { renderPart } from '../lib/render.mjs';

const USAGE = `usage: npm run film -- <subcommand> [args]

  part <scene> <cue.json> [--shot <video>] [--out <mp4>] [--keep] [--still <t> <png>] [--frame top,bottom]
  build <reel.json> [--frame top,bottom]
  join <out.mp4> <part.mp4>...
  still <clip> <t> [--width 1440] [--out <png>]
  sheet <clip> [--every 1.5] [--out <png>]
  check <clip>...
  encode <master> <name> <crf-av1> <crf-h264> [--tall]`;

function fail(message) {
	console.error(`film: ${message}`);
	process.exit(1);
}

// Positionals and flags in one walk. --keep and --tall are bare; --still takes a
// time and a path; every other flag takes one value.
function args(argv) {
	const positionals = [];
	const flags = {};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (!a.startsWith('--')) {
			positionals.push(a);
			continue;
		}
		const key = a.slice(2);
		if (key === 'keep' || key === 'tall') {
			flags[key] = true;
			continue;
		}
		if (key === 'still') {
			if (i + 2 >= argv.length) fail('--still needs a time and a png path');
			flags.still = [argv[i + 1], argv[i + 2]];
			i += 2;
			continue;
		}
		if (i + 1 >= argv.length) fail(`--${key} needs a value`);
		flags[key] = argv[i + 1];
		i += 1;
	}
	return { positionals, flags };
}

// The safe area: how much of the top and bottom of the frame the page's own
// chrome covers when a reel plays behind it. It moves only the three shared
// pieces of furniture (caption, chain header, foot readout); see film/README.md.
function parseFrame(spec) {
	if (spec === undefined) return { top: 0, bottom: 0 };
	const parts = String(spec).split(',');
	if (parts.length !== 2)
		fail(`--frame must be "top,bottom" in pixels, got ${JSON.stringify(spec)}`);
	const top = Number(parts[0]);
	const bottom = Number(parts[1]);
	if (!Number.isFinite(top) || !Number.isFinite(bottom) || top < 0 || bottom < 0) {
		fail(`--frame must be two numbers of pixels, 0 or more, got ${JSON.stringify(spec)}`);
	}
	return { top, bottom };
}

// The same, from a reel file: an object { "top": n, "bottom": n }.
function parseFrameObject(value, where) {
	if (value === undefined) return { top: 0, bottom: 0 };
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		fail(`${where}: "frame" must be an object with "top" and "bottom"`);
	}
	const bad = Object.keys(value).filter((k) => k !== 'top' && k !== 'bottom');
	if (bad.length)
		fail(
			`${where}: "frame" has unknown key${bad.length > 1 ? 's' : ''} ${bad.map((k) => `"${k}"`).join(', ')}`
		);
	if (
		!Number.isFinite(value.top) ||
		value.top < 0 ||
		!Number.isFinite(value.bottom) ||
		value.bottom < 0
	) {
		fail(
			`${where}: "frame" must be two numbers of pixels, 0 or more, got ${JSON.stringify(value)}`
		);
	}
	return { top: value.top, bottom: value.bottom };
}

async function loadScene(name) {
	const dir = join(repoRoot(), 'film', 'scenes', name);
	const file = join(dir, 'scene.mjs');
	if (!existsSync(file)) fail(`no scene called "${name}" under film/scenes`);
	let scene;
	try {
		scene = await import(pathToFileURL(file).href);
	} catch (err) {
		fail(`scene "${name}" could not be loaded: ${err.message}`);
	}
	if (
		!scene.name ||
		!['frames', 'overlay', 'auto'].includes(scene.mode) ||
		!scene.parse ||
		!scene.frames
	) {
		fail(
			`scene "${name}" must export name, mode ("frames", "overlay" or "auto"), parse(scenario, ctx) and frames(plan, ctx)`
		);
	}
	return { scene, dir };
}

function readCue(path) {
	let raw;
	try {
		raw = readFileSync(path, 'utf8');
	} catch {
		fail(`cannot read ${path}`);
	}
	try {
		return JSON.parse(raw);
	} catch (err) {
		fail(`${path}: not valid JSON (${err.message})`);
	}
}

// The key a rendered part is cached under: the cue's bytes, the scene's two
// source files' bytes, the shot's size and mtime, and the size and mtime of
// every file the scene declares in sources (the tile scene reads a picture or
// a clip). The safe area is in it too, since it is drawn into the pixels. A
// part whose file already exists is reused, so a re-run of build only redoes
// what changed.
function partKey(sceneDir, cuePath, shot, frame, sources = []) {
	const h = createHash('sha256');
	h.update('cue\0');
	h.update(readFileSync(cuePath));
	h.update('scene\0');
	h.update(readFileSync(join(sceneDir, 'scene.mjs')));
	h.update('page\0');
	h.update(readFileSync(join(sceneDir, 'scene.page.js')));
	if (shot) {
		const st = statSync(shot);
		h.update(`shot\0${st.size}\0${st.mtimeMs}\0`);
	} else {
		h.update('shot\0none\0');
	}
	for (const file of sources) {
		let st;
		try {
			st = statSync(file);
		} catch {
			fail(`cannot read ${file}, named by the scene's sources`);
		}
		h.update(`source\0${st.size}\0${st.mtimeMs}\0`);
	}
	h.update(`frame\0${frame.top},${frame.bottom}`);
	return h.digest('hex').slice(0, 16);
}

// The files a scene reads besides its cue and its shot, when it declares
// sources(scenario, ctx): a scene that has none gives an empty list. The
// context is the one parse gets.
async function declaredSources(scene, scenario, cuePath, shot) {
	if (typeof scene.sources !== 'function') return [];
	const config = loadConfig();
	const ctx = { fps: config.fps, width: config.width, height: config.height, cue: cuePath };
	if (shot && scene.mode !== 'frames') ctx.frames = (await ff.probe(shot)).frames;
	const list = await scene.sources(scenario, ctx);
	if (!Array.isArray(list) || list.some((p) => typeof p !== 'string')) {
		fail(`scene "${scene.name}": sources(scenario, ctx) must return an array of file paths`);
	}
	return list;
}

async function cmdPart(positionals, flags) {
	const [name, cueArg] = positionals;
	if (!name || !cueArg) fail(`part needs a scene and a cue file\n${USAGE}`);
	const config = loadConfig();
	const { scene, dir } = await loadScene(name);
	const scenario = readCue(cueArg);
	const frame = parseFrame(flags.frame);
	const still = flags.still ?? null;
	let shot = null;
	if (flags.shot) {
		shot = resolveInput(flags.shot, [config.footage]);
		if (!shot) fail(`cannot read ${flags.shot}`);
	}
	const sources = await declaredSources(scene, scenario, cueArg, shot);
	const out = flags.out
		? resolve(flags.out)
		: join(config.work, 'parts', `${name}-${partKey(dir, cueArg, shot, frame, sources)}.mp4`);
	let result;
	try {
		result = await renderPart({
			scene,
			sceneDir: dir,
			scenario,
			cue: cueArg,
			out,
			shot,
			keep: !!flags.keep,
			still,
			frame
		});
	} catch (err) {
		fail(`${name}: ${err.message}`);
	}
	if (result.still) {
		console.log(
			`${name}: still ${result.out} (frame ${result.frame} of ${result.total}, t=${still[0]}s)`
		);
	} else {
		console.log(
			`${name}: wrote ${result.out} (${config.width}x${config.height}, ${result.fps} fps, ` +
				`${result.rendered}/${result.total} frames rendered, ${result.seconds.toFixed(2)} s, ${result.secs} s)`
		);
	}
}

async function cmdBuild(positionals, flags) {
	const [reelArg] = positionals;
	if (!reelArg) fail(`build needs a reel file\n${USAGE}`);
	const config = loadConfig();
	const reelDir = dirname(
		resolve(reelArg.startsWith('/') ? reelArg : join(process.cwd(), reelArg))
	);
	const reel = readCue(reelArg);
	if (typeof reel !== 'object' || reel === null || Array.isArray(reel))
		fail(`${reelArg}: the reel must be a JSON object`);
	const extra = Object.keys(reel).filter((k) => k !== 'name' && k !== 'parts' && k !== 'frame');
	if (extra.length) {
		fail(
			`${reelArg}: unknown key${extra.length > 1 ? 's' : ''} ${extra.map((k) => `"${k}"`).join(', ')}` +
				`; allowed keys are "name", "parts", "frame"`
		);
	}
	if (typeof reel.name !== 'string' || !reel.name)
		fail(`${reelArg}: "name" must be a non-empty string`);
	if (!Array.isArray(reel.parts) || reel.parts.length === 0)
		fail(`${reelArg}: "parts" must be a non-empty array`);
	// The reel's own safe area is parsed inside the loop, where each part's own
	// frame wins over it. Validating it here too would parse it twice for nothing.

	const files = [];
	const lines = [];
	// Every part's frame count, and the dissolve asked for at each seam, for the join.
	const counts = [];
	const dissolves = [];
	for (let i = 0; i < reel.parts.length; i++) {
		const part = reel.parts[i];
		const where = `${reelArg}: part ${i}`;
		if (typeof part !== 'object' || part === null || Array.isArray(part))
			fail(`${where}: must be an object`);
		const bad = Object.keys(part).filter(
			(k) =>
				k !== 'shot' &&
				k !== 'scene' &&
				k !== 'cue' &&
				k !== 'keep' &&
				k !== 'frame' &&
				k !== 'dissolve'
		);
		if (bad.length) {
			fail(
				`${where}: unknown key${bad.length > 1 ? 's' : ''} ${bad.map((k) => `"${k}"`).join(', ')}`
			);
		}
		// A dissolve crosses this part in over the one before it, for that many seconds. Its
		// length is checked against the two parts at the join, where both are known.
		if (part.dissolve !== undefined && !(typeof part.dissolve === 'number' && part.dissolve > 0)) {
			fail(`${where}: "dissolve" must be a number of seconds above zero`);
		}
		if (i === 0 && part.dissolve !== undefined) {
			fail(`${where}: the first part has nothing to dissolve in over`);
		}
		// A part's own safe area wins; the reel's is the default for all of them.
		// --frame on the command sets it for the whole reel instead, which is how
		// one reel file is built both plain, for the review page, and framed, for
		// the hero.
		const frame = flags.frame
			? parseFrame(flags.frame)
			: parseFrameObject(part.frame ?? reel.frame, where);
		const withScene = part.scene !== undefined || part.cue !== undefined;
		if (withScene && (!part.scene || !part.cue))
			fail(`${where}: a drawn part needs both "scene" and "cue"`);
		if (!withScene && !part.shot) fail(`${where}: needs "shot", or "scene" and "cue"`);

		if (!withScene) {
			const shot = resolveInput(part.shot, [reelDir, repoRoot(), config.footage]);
			if (!shot) fail(`${where}: cannot read shot ${part.shot}`);
			const info = await ff.probe(shot);
			files.push(shot);
			counts.push(info.frames);
			dissolves.push(part.dissolve ?? 0);
			lines.push([i + 1, '(footage)', info.frames, info.frames / info.fps, 'as-is']);
			continue;
		}

		const { scene, dir } = await loadScene(part.scene);
		const cue = resolveInput(part.cue, [reelDir, join(repoRoot(), 'film'), repoRoot()]);
		if (!cue) fail(`${where}: cannot read cue ${part.cue}`);
		const scenario = readCue(cue);
		let shot = null;
		if (part.shot) {
			shot = resolveInput(part.shot, [reelDir, repoRoot(), config.footage]);
			if (!shot) fail(`${where}: cannot read shot ${part.shot}`);
		}
		const sources = await declaredSources(scene, scenario, part.cue, shot);
		const out = join(
			config.work,
			'parts',
			`${part.scene}-${partKey(dir, cue, shot, frame, sources)}.mp4`
		);
		let status;
		let frames;
		let seconds;
		if (existsSync(out)) {
			status = 'reused';
			const info = await ff.probe(out);
			frames = info.frames;
			seconds = info.frames / info.fps;
		} else {
			status = 'rendered';
			let result;
			try {
				result = await renderPart({
					scene,
					sceneDir: dir,
					scenario,
					cue: part.cue,
					out,
					shot,
					keep: part.keep === true,
					still: null,
					frame
				});
			} catch (err) {
				fail(`${where}: ${part.scene}: ${err.message}`);
			}
			frames = result.total;
			seconds = result.seconds;
		}
		files.push(out);
		counts.push(frames);
		dissolves.push(part.dissolve ?? 0);
		lines.push([i + 1, part.scene, frames, seconds, status]);
	}

	console.log(`${reel.name}: ${reel.parts.length} parts`);
	for (const [index, label, frames, seconds, status] of lines) {
		console.log(
			`  ${String(index).padStart(3)}  ${label.padEnd(9)}  ${String(frames).padStart(5)} frames  ` +
				`${seconds.toFixed(2).padStart(7)} s  ${status}`
		);
	}
	// A reel built with --frame is kept beside the plain one under its own name,
	// so the two never overwrite each other.
	const framed = flags.frame ? `-framed-${String(flags.frame).split(',').join('-')}` : '';
	const out = join(config.work, 'reels', `${reel.name}${framed}.mp4`);
	const seams = dissolves.filter((seconds) => seconds > 0).length;
	const expected =
		counts.reduce((sum, n) => sum + n, 0) -
		dissolves.reduce((sum, n) => sum + Math.round(n * config.fps), 0);
	// The bands are shaded under the reel's safe area: the one on the command, or the reel's own.
	const bandsUnder = flags.frame
		? parseFrame(flags.frame)
		: reel.frame === undefined
			? null
			: parseFrameObject(reel.frame, reelArg);
	try {
		await ff.joinParts({
			parts: files,
			out,
			dissolves,
			frames: counts,
			frame: bandsUnder,
			width: config.width,
			height: config.height
		});
	} catch (err) {
		fail(`${reelArg}: ${err.message}`);
	}
	const joined = await ff.probe(out);
	console.log(
		`${reel.name}: joined ${reel.parts.length} parts, ${joined.frames} frames, ` +
			`${(joined.frames / joined.fps).toFixed(2)} s, ${seams} dissolve${seams === 1 ? '' : 's'} -> ${out}`
	);
	if (joined.frames !== expected) {
		fail(`${reel.name}: ${joined.frames} frames after the join, expected ${expected}`);
	}
	const ok = await checkOne(out, config);
	if (!ok) fail('the joined reel failed its check');
}

async function checkOne(clip, config) {
	let info;
	try {
		info = await ff.probe(clip);
	} catch (err) {
		console.log(`  check: ${clip}: ${err.message}`);
		return false;
	}
	const fails = [];
	if (info.width !== config.width || info.height !== config.height) {
		fails.push(`${info.width}x${info.height}, not ${config.width}x${config.height}`);
	}
	if (Math.abs(info.fps - config.fps) > 1e-6)
		fails.push(`${info.num}/${info.den} fps, not ${config.fps}`);
	if (info.pixFmt !== 'yuv420p') fails.push(`${info.pixFmt}, not yuv420p`);
	if (info.videoStreams !== 1) fails.push(`${info.videoStreams} video streams, not one`);
	if (info.audioStreams !== 0) fails.push(`${info.audioStreams} audio streams, not none`);
	const verdict = fails.length ? fails.join('; ') : 'ok';
	console.log(`  check: ${basename(clip)}  ${verdict}`);
	return fails.length === 0;
}

async function cmdJoin(positionals) {
	const [out, ...parts] = positionals;
	if (!out || parts.length === 0) fail(`join needs an out file and one part or more\n${USAGE}`);
	for (const part of parts) {
		if (!existsSync(part)) fail(`cannot read ${part}`);
	}
	await ff.joinParts({ parts: parts.map((p) => resolve(p)), out: resolve(out) });
	console.log(`join: ${parts.length} parts -> ${out}`);
}

async function cmdStill(positionals, flags) {
	const [clip, t] = positionals;
	if (!clip || t === undefined) fail(`still needs a clip and a time\n${USAGE}`);
	if (!Number.isFinite(Number(t)) || Number(t) < 0)
		fail(`--still time must be a number of seconds, 0 or more, got ${JSON.stringify(t)}`);
	if (!existsSync(clip)) fail(`cannot read ${clip}`);
	const width = flags.width === undefined ? 1440 : Number(flags.width);
	if (!Number.isInteger(width) || width <= 0)
		fail(`--width must be a whole number of pixels, got ${JSON.stringify(flags.width)}`);
	const out = flags.out ?? `${basename(clip).replace(/\.[^.]+$/, '')}-${t}s.png`;
	await ff.still({ src: clip, at: Number(t), out, width });
	console.log(`still: ${out} at ${t} s, ${width} px wide`);
}

async function cmdSheet(positionals, flags) {
	const [clip] = positionals;
	if (!clip) fail(`sheet needs a clip\n${USAGE}`);
	if (!existsSync(clip)) fail(`cannot read ${clip}`);
	const every = flags.every === undefined ? 1.5 : Number(flags.every);
	if (!Number.isFinite(every) || every <= 0)
		fail(`--every must be a positive number of seconds, got ${JSON.stringify(flags.every)}`);
	const out = flags.out ?? `${basename(clip).replace(/\.[^.]+$/, '')}-sheet.png`;
	const done = await ff.sheet({ src: clip, out, every });
	console.log(
		`sheet: ${out} (${done.count} stills one every ${done.step} frames, ${cols(done)} tile)`
	);
}

function cols(done) {
	return `${done.cols}x${done.rows}`;
}

async function cmdCheck(positionals) {
	if (positionals.length === 0) fail(`check needs a clip or more\n${USAGE}`);
	const config = loadConfig();
	let allOk = true;
	console.log(
		'  clip                                    size        fps     pixfmt    video audio'
	);
	for (const clip of positionals) {
		let info = null;
		let error = null;
		try {
			info = await ff.probe(clip);
		} catch (err) {
			error = err.message.split('\n')[0];
		}
		if (!info) {
			console.log(`  ${clip.padEnd(40)}  ${error}`);
			allOk = false;
			continue;
		}
		const fails = [];
		if (info.width !== config.width || info.height !== config.height) {
			fails.push(`${info.width}x${info.height}, not ${config.width}x${config.height}`);
		}
		if (Math.abs(info.fps - config.fps) > 1e-6)
			fails.push(`${info.num}/${info.den} fps, not ${config.fps}`);
		if (info.pixFmt !== 'yuv420p') fails.push(`${info.pixFmt}, not yuv420p`);
		if (info.videoStreams !== 1) fails.push(`${info.videoStreams} video streams, not one`);
		if (info.audioStreams !== 0) fails.push(`${info.audioStreams} audio streams, not none`);
		const verdict = fails.length ? fails.join('; ') : 'ok';
		console.log(
			`  ${clip.padEnd(40)}  ${`${info.width}x${info.height}`.padEnd(10)}  ` +
				`${`${info.num}/${info.den}`.padEnd(8)}  ${(info.pixFmt ?? '-').padEnd(9)}  ` +
				`${String(info.videoStreams).padEnd(5)} ${String(info.audioStreams).padEnd(5)} ${verdict}`
		);
		if (fails.length) allOk = false;
	}
	if (!allOk) fail('a clip failed its check');
}

// --tall names the two files the way the site names a phone's own framing of a
// take (<name>.av1-tall.mp4 and <name>-tall.mp4) rather than a smaller copy of
// the wide one (<name>.av1-small.mp4 and <name>-small.mp4), since
// src/lib/media.ts lists them under those names.
async function cmdEncode(positionals, flags) {
	const [master, name, crfAv1, crfH264] = positionals;
	if (!master || !name || crfAv1 === undefined || crfH264 === undefined) {
		fail(`encode needs a master, a name and two crf values\n${USAGE}`);
	}
	if (!existsSync(master)) fail(`cannot read ${master}`);
	if (!/^\d+$/.test(String(crfAv1)) || !/^\d+$/.test(String(crfH264)))
		fail('crf values must be whole numbers');
	const config = loadConfig();
	const tall = flags.tall === true;
	const av1Out = join(config.media, tall ? `${name}.av1-tall.mp4` : `${name}.av1.mp4`);
	const h264Out = join(config.media, tall ? `${name}-tall.mp4` : `${name}.mp4`);
	await ff.encodeAv1({ src: master, out: av1Out, crf: Number(crfAv1) });
	await ff.encodeH264({ src: master, out: h264Out, crf: Number(crfH264) });
	console.log(
		`encode: wrote ${av1Out} (libsvtav1, preset 6, crf ${crfAv1}) and ${h264Out} (libx264, preset slow, crf ${crfH264})`
	);
}

const [cmd, ...rest] = process.argv.slice(2);
const { positionals, flags } = args(rest);
const handlers = {
	part: () => cmdPart(positionals, flags),
	build: () => cmdBuild(positionals, flags),
	join: () => cmdJoin(positionals),
	still: () => cmdStill(positionals, flags),
	sheet: () => cmdSheet(positionals, flags),
	check: () => cmdCheck(positionals),
	encode: () => cmdEncode(positionals, flags)
};
try {
	if (!handlers[cmd]) {
		console.error(cmd ? `film: unknown subcommand "${cmd}"` : 'film: no subcommand given');
		console.error(USAGE);
		process.exit(1);
	}
	await handlers[cmd]();
} catch (err) {
	fail(err.message);
}
