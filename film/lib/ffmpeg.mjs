// Every ffmpeg and ffprobe call the film system makes, in one place. The tools
// are run with spawn and an argument array, never through a shell, so a path
// with a space in it is nobody's problem. Encodes follow the ones the tools
// already used: the shots were cut with libx264 crf 10 (see
// reel/air/how-it-was-made.txt for the command), the parts are cut the same way,
// and the site's two encodes are the pair of commands in the site README's
// "The video files". There is no -vsync anywhere: this ffmpeg rejects it.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// A mono face for the contact sheet's timecodes, found once. fc-match names the
// system's own; the fallback is the common Arch path.
let monoFontFile = null;
function fontFile() {
	if (monoFontFile) return monoFontFile;
	try {
		const { stdout } = runOut('fc-match', ['-f', '%{file}', 'monospace']);
		monoFontFile = stdout.trim();
	} catch {
		monoFontFile = '/usr/share/fonts/TTF/DejaVuSansMono.ttf';
	}
	return monoFontFile;
}

// Run a tool and let its stderr through only when it fails: ffmpeg is chatty
// and its last lines are the useful ones.
function runOut(tool, args) {
	return new Promise((done, fail) => {
		const child = spawn(tool, args, { stdio: ['ignore', 'pipe', 'pipe'] });
		let out = '';
		let err = '';
		child.stdout.on('data', (d) => {
			out += d;
		});
		child.stderr.on('data', (d) => {
			err += d;
			if (err.length > 20000) err = err.slice(-20000);
		});
		child.on('error', fail);
		child.on('close', (code) => {
			if (code === 0) done({ stdout: out, stderr: err });
			else
				fail(new Error(`${tool} exited with ${code}:\n${err.split('\n').slice(-12).join('\n')}`));
		});
	});
}

async function run(tool, args) {
	await runOut(tool, args);
}

// Thin wrappers for callers outside this module (render.mjs composites a still
// from two PNGs): the same spawn-and-collect-stderr discipline.
export function ffmpeg(args) {
	return run('ffmpeg', args);
}

export function ffprobe(args) {
	return run('ffprobe', args);
}

// A tool that writes bytes to its stdout, collected as they are: the collector
// above joins them into text, which raw pixel data would not survive. input,
// when given, is written to the tool's stdin first.
function runBytes(tool, args, input) {
	return new Promise((done, fail) => {
		const child = spawn(tool, args, { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
		const chunks = [];
		let err = '';
		child.stdout.on('data', (d) => {
			chunks.push(d);
		});
		child.stderr.on('data', (d) => {
			err += d;
			if (err.length > 20000) err = err.slice(-20000);
		});
		child.on('error', fail);
		child.on('close', (code) => {
			if (code === 0) done(Buffer.concat(chunks));
			else
				fail(new Error(`${tool} exited with ${code}:\n${err.split('\n').slice(-12).join('\n')}`));
		});
		if (input) child.stdin.end(input);
	});
}

// A picture or a clip brought down onto a grid of cells, the way the site's
// 8-bit tiles are set on theirs (make-strip.py's scale=160:100:flags=area): each
// cell is the average of the pixels over it. A still (a png, a jpeg, a webp)
// gives one frame whatever is asked for; a clip gives `frames` frames from
// `from` seconds in, at the reel's frame rate, and fewer when it runs out. What
// comes back is raw rgb24, width times height times three bytes a frame.
export async function gridFrames({ input, width, height, frames = 1, from = 0, fps = 24 }) {
	const still = /\.(png|jpe?g|webp)$/i.test(input);
	const scale = `scale=${width}:${height}:flags=area`;
	const args = ['-v', 'error', '-nostdin'];
	if (!still && from > 0) args.push('-ss', String(from));
	args.push(
		'-i',
		input,
		'-vf',
		still ? scale : `fps=${fps},${scale}`,
		'-frames:v',
		String(frames),
		'-f',
		'rawvideo',
		'-pix_fmt',
		'rgb24',
		'pipe:1'
	);
	const bytes = await runBytes('ffmpeg', args);
	const frameBytes = width * height * 3;
	if (bytes.length === 0 || bytes.length % frameBytes !== 0) {
		throw new Error(
			`${input}: expected whole frames of ${width}x${height} rgb, got ${bytes.length} bytes`
		);
	}
	return { bytes, frames: bytes.length / frameBytes };
}

// The glow the site's tiles carry is their bright cells put through this curve
// (make-strip.py's curves=all='0/0 0.45/0 0.7/0.45 1/1') and then blurred: a
// dark cell gives nothing and a bright one all it has. ffmpeg draws a curve as
// a natural cubic spline, so rather than draw it again by hand, ffmpeg is asked
// for it: a ramp of the 256 values goes in, the curve is applied, and the 256
// that come out are the table a scene looks its cells up in.
const GLOW_CURVE = '0/0 0.45/0 0.7/0.45 1/1';

export async function curveTable(curve = GLOW_CURVE) {
	const ramp = Buffer.alloc(256 * 3);
	for (let v = 0; v < 256; v++) ramp.fill(v, v * 3, v * 3 + 3);
	const out = await runBytes(
		'ffmpeg',
		[
			'-v',
			'error',
			'-nostdin',
			'-f',
			'rawvideo',
			'-pix_fmt',
			'rgb24',
			'-s',
			'256x1',
			'-i',
			'pipe:0',
			'-vf',
			`curves=all='${curve}'`,
			'-frames:v',
			'1',
			'-f',
			'rawvideo',
			'-pix_fmt',
			'rgb24',
			'pipe:1'
		],
		ramp
	);
	return Array.from({ length: 256 }, (unused, v) => out[v * 3]);
}

function mkdirFor(file) {
	const dir = dirname(file);
	if (dir) mkdirSync(dir, { recursive: true });
}

// Everything about a video the system needs to know: size, frame rate, frame
// count, pixel format, and whether there is sound. nb_frames is missing on some
// containers, so the duration and the frame rate stand in for it there.
export async function probe(file) {
	const { stdout } = await runOut('ffprobe', [
		'-v',
		'error',
		'-show_entries',
		'stream=index,codec_type,codec_name,width,height,r_frame_rate,pix_fmt,nb_frames,duration',
		'-of',
		'json',
		file
	]);
	const data = JSON.parse(stdout);
	const streams = data.streams ?? [];
	const videos = streams.filter((s) => s.codec_type === 'video');
	const audios = streams.filter((s) => s.codec_type === 'audio');
	const v = videos[0];
	if (!v) throw new Error(`no video stream in ${file}`);
	const [num, den] = String(v.r_frame_rate).split('/').map(Number);
	if (!num || !den) throw new Error(`cannot read frame rate of ${file}`);
	const fps = num / den;
	const frames = v.nb_frames ? Number(v.nb_frames) : Math.round(Number(v.duration) * fps);
	return {
		width: v.width,
		height: v.height,
		num,
		den,
		fps,
		frames,
		pixFmt: v.pix_fmt ?? null,
		videoStreams: videos.length,
		audioStreams: audios.length
	};
}

// The design size, as film.config.json keeps it. The shot cutter scales to it.
const DESIGN_W = 1920;
const DESIGN_H = 1080;

// A shot cut out of a master by frame range, the command the reel's own notes
// record (reel/air/how-it-was-made.txt): trim by frames, scale to 1920 by 1080
// with lanczos, yuv420p, libx264 crf 10, no sound. from is the first frame's
// index, to is one past the last.
export async function cutShot({ src, out, from, to, width = DESIGN_W, height = DESIGN_H }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-i',
		src,
		'-vf',
		`trim=start_frame=${from}:end_frame=${to},setpts=PTS-STARTPTS,scale=${width}:${height}:flags=lanczos,format=yuv420p`,
		'-frames:v',
		String(to - from),
		'-an',
		'-c:v',
		'libx264',
		'-crf',
		'10',
		'-preset',
		'medium',
		'-pix_fmt',
		'yuv420p',
		out
	]);
}

// A captured PNG sequence (f-00001.png and on, in capture order) into a part,
// as card.mjs encoded its frames: read as an image2 sequence at the frame rate,
// libx264, yuv420p, no sound.
export async function encodeFrames({ dir, frames, fps, out, crf = 10 }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-framerate',
		String(fps),
		'-start_number',
		'1',
		'-i',
		join(dir, 'f-%05d.png'),
		'-frames:v',
		String(frames),
		'-an',
		'-c:v',
		'libx264',
		'-crf',
		String(crf),
		'-preset',
		'medium',
		'-pix_fmt',
		'yuv420p',
		'-movflags',
		'+faststart',
		out
	]);
}

// The captures composited onto a shot, moved from overlay.mjs's encode: the
// captures are read as an image2 sequence at the shot's frame rate, so PNG j
// lands on timestamp (j-1)/fps exactly, and setpts shifts the whole sequence by
// the first overlaid frame's index, so PNG j ends up on the timestamp of frame
// indices[j-1], exactly. (A concat list with per-file durations was tried first
// and abandoned: the demuxer snaps durations to the PNG's own 1/25 s frame
// grid, which drifts the pairing.) The output is cut at the shot's own length.
function enableExpr(runs, fps) {
	return runs
		.map(([a, b]) => `between(t,${(a / fps - 0.001).toFixed(6)},${(b / fps + 0.001).toFixed(6)})`)
		.join('+');
}

export async function compositeOverlay({ video, seqDir, out, first, runs, fps, frames }) {
	mkdirFor(out);
	const shift = (first / fps).toFixed(8);
	const filter =
		`[0:v]setpts=PTS-STARTPTS[base];` +
		`[1:v]setpts=PTS+${shift}/TB[op];` +
		`[base][op]overlay=format=auto:format=yuv420:enable='${enableExpr(runs, fps)}'[v]`;
	await run('ffmpeg', [
		'-y',
		'-i',
		video,
		'-framerate',
		String(fps),
		'-i',
		join(seqDir, 'f-%05d.png'),
		'-filter_complex',
		filter,
		'-map',
		'[v]',
		'-an',
		'-t',
		String((frames - 0.5) / fps),
		'-c:v',
		'libx264',
		'-crf',
		'10',
		'-preset',
		'medium',
		'-pix_fmt',
		'yuv420p',
		'-movflags',
		'+faststart',
		out
	]);
}

// A shot with nothing drawn on it, re-encoded as the parts are. osd.mjs and
// overlay.mjs did the same when no cue landed inside the clip.
export async function encodePlain({ video, out, crf = 10 }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-i',
		video,
		'-an',
		'-c:v',
		'libx264',
		'-crf',
		String(crf),
		'-preset',
		'medium',
		'-pix_fmt',
		'yuv420p',
		'-movflags',
		'+faststart',
		out
	]);
}

/*
 * The two bands a reel built with a safe area is shaded under. The safe area moves the furniture
 * off the edges of the frame, where the page's own header and links stand; on the page the film
 * runs under them with no card over it, and a header drawn in white and grey has to read over any
 * frame. So the top band is ink under the header and comes out again below where the furniture
 * stands, and the foot comes in above the readout. Each is made once, as a picture of the frame's
 * width, and laid over every part at the join; a reel built without a safe area is not touched.
 */
const BAND_TOP = { under: 0.55, at: 0.45, below: 160 };
const BAND_FOOT = { above: 110, at: 0.55, under: 0.7 };

async function bands({ width, height, top, bottom }) {
	const dir = mkdtempSync(join(tmpdir(), 'film-bands-'));
	const files = { dir };
	// One picture, `rows` tall, its ink at the opacity each row of `opacity` names: the rows are
	// filled here and ffmpeg only writes them out as a png.
	const picture = async (name, rows, opacity) => {
		if (rows > height) throw new Error(`a band of ${rows} px does not fit ${height} px`);
		const file = join(dir, name);
		const rgba = Buffer.alloc(width * rows * 4);
		for (let y = 0; y < rows; y++) {
			const alpha = Math.round(255 * Math.max(0, Math.min(1, opacity(y))));
			rgba.fill(Buffer.from([5, 5, 6, alpha]), y * width * 4, (y + 1) * width * 4);
		}
		await runBytes(
			'ffmpeg',
			[
				'-v',
				'error',
				'-y',
				'-f',
				'rawvideo',
				'-pix_fmt',
				'rgba',
				'-s',
				`${width}x${rows}`,
				'-i',
				'pipe:0',
				'-frames:v',
				'1',
				file
			],
			rgba
		);
		return file;
	};
	try {
		if (top > 0) {
			files.top = await picture('top.png', top + BAND_TOP.below, (y) =>
				y < top
					? BAND_TOP.under - ((BAND_TOP.under - BAND_TOP.at) * y) / top
					: BAND_TOP.at * (1 - (y - top) / BAND_TOP.below)
			);
		}
		if (bottom > 0) {
			files.foot = await picture('foot.png', bottom + BAND_FOOT.above, (y) =>
				y < BAND_FOOT.above
					? (BAND_FOOT.at * y) / BAND_FOOT.above
					: BAND_FOOT.at + ((BAND_FOOT.under - BAND_FOOT.at) * (y - BAND_FOOT.above)) / bottom
			);
		}
	} catch (err) {
		rmSync(dir, { recursive: true, force: true });
		throw err;
	}
	return files;
}

// Parts joined and encoded once, as assemble.py joins the reel: every part is already 1920 by
// 1080, 24 frames a second, yuv420p, without sound, so the join is one filter and one encode.
// A cut is the concat filter. Where a part asks for a dissolve, the join at that seam is the
// xfade filter instead, the two parts overlapping for exactly that long: `dissolves[i]` is the
// seconds part i crosses in over part i - 1 (0 or nothing for a cut), and `frames` is every
// part's frame count, which the overlap is counted in so that it is a whole number of frames.
// `frame`, when given, is the reel's safe area, and every part is shaded under its two bands.
export async function joinParts({
	parts,
	out,
	crf = 10,
	dissolves = [],
	frames = [],
	frame = null,
	width = DESIGN_W,
	height = DESIGN_H
}) {
	mkdirFor(out);
	const fps = 24;
	const shade =
		frame && (frame.top > 0 || frame.bottom > 0) ? await bands({ width, height, ...frame }) : null;
	try {
		const inputs = [];
		for (const part of parts) inputs.push('-i', part);
		if (shade?.top) inputs.push('-i', shade.top);
		if (shade?.foot) inputs.push('-i', shade.foot);
		const topAt = parts.length;
		const footAt = parts.length + (shade?.top ? 1 : 0);
		// xfade counts time, and wants both sides on one timebase and starting at zero; concat is
		// content with either, so every part gets the same treatment, and the bands over it first.
		const chain = [];
		for (let i = 0; i < parts.length; i++) {
			chain.push(`[${i}:v]settb=AVTB,setpts=PTS-STARTPTS[p${i}]`);
			let from = `p${i}`;
			if (shade?.top) {
				chain.push(`[${from}][${topAt}:v]overlay=0:0:eof_action=repeat[t${i}]`);
				from = `t${i}`;
			}
			if (shade?.foot) {
				chain.push(`[${from}][${footAt}:v]overlay=0:H-h:eof_action=repeat,format=yuv420p[f${i}]`);
				from = `f${i}`;
			}
			chain.push(`[${from}]null[s${i}]`);
		}
		chain.push(`[s0]null[v0]`);
		let acc = 'v0';
		let held = frames[0];
		for (let i = 1; i < parts.length; i++) {
			const seconds = dissolves[i] ?? 0;
			if (seconds > 0) {
				if (!(held > 0) || !(frames[i] > 0)) {
					throw new Error('a dissolve needs the frame count of every part');
				}
				const overlap = Math.round(seconds * fps);
				if (overlap <= 0 || overlap * 2 >= Math.min(held, frames[i])) {
					throw new Error(
						`the ${seconds} s dissolve into part ${i + 1} is not between zero and half of the shorter part beside it`
					);
				}
				chain.push(
					`[${acc}][s${i}]xfade=transition=fade:duration=${(overlap / fps).toFixed(6)}:offset=${((held - overlap) / fps).toFixed(6)}[x${i}]`
				);
				acc = `x${i}`;
				held += frames[i] - overlap;
			} else {
				chain.push(`[${acc}][s${i}]concat=n=2:v=1:a=0[c${i}]`);
				acc = `c${i}`;
				held += frames[i];
			}
		}
		chain.push(`[${acc}]null[out]`);
		await run('ffmpeg', [
			'-y',
			...inputs,
			'-filter_complex',
			chain.join(';'),
			'-map',
			'[out]',
			'-an',
			'-c:v',
			'libx264',
			'-crf',
			String(crf),
			'-preset',
			'medium',
			'-pix_fmt',
			'yuv420p',
			'-movflags',
			'+faststart',
			out
		]);
		return { frames: held };
	} finally {
		if (shade) rmSync(shade.dir, { recursive: true, force: true });
	}
}

// The site's two encodes of one wide file, the pair of commands in the site
// README's "The video files". Both open with their index, so the first frame
// does not wait for the last, and neither carries sound.
export async function encodeAv1({ src, out, crf }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-i',
		src,
		'-c:v',
		'libsvtav1',
		'-preset',
		'6',
		'-crf',
		String(crf),
		'-pix_fmt',
		'yuv420p',
		'-movflags',
		'+faststart',
		'-an',
		out
	]);
}

export async function encodeH264({ src, out, crf }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-i',
		src,
		'-c:v',
		'libx264',
		'-preset',
		'slow',
		'-crf',
		String(crf),
		'-pix_fmt',
		'yuv420p',
		'-movflags',
		'+faststart',
		'-an',
		out
	]);
}

// One frame at a time, scaled to a width (default 1440, the width the overlays
// are sized to read at). Seeking happens after -i, the way picture/README keeps
// it: seeking before the input can hand back an empty frame.
export async function still({ src, at, out, width = 1440 }) {
	mkdirFor(out);
	await run('ffmpeg', [
		'-y',
		'-i',
		src,
		'-ss',
		Number(at).toFixed(6),
		'-vf',
		`scale=${width}:-2:flags=lanczos`,
		'-frames:v',
		'1',
		out
	]);
}

// A contact sheet: a tile of stills at a given interval, each with its own
// timecode. The stills are chosen by frame index, not by the fps filter, so
// each tile keeps the timestamp of the frame it shows.
export async function sheet({ src, out, every = 1.5, width = 480 }) {
	const info = await probe(src);
	if (!info.frames) throw new Error(`cannot count the frames of ${src}`);
	const step = Math.max(1, Math.round(info.fps * every));
	const count = Math.ceil(info.frames / step);
	const cols = Math.min(count, Math.ceil(Math.sqrt(count)));
	const rows = Math.ceil(count / cols);
	mkdirFor(out);
	const dt =
		`drawtext=fontfile=${fontFile()}:text='%{pts\\:hms}':fontsize=16:fontcolor=white` +
		`:box=1:boxcolor=0x050506@0.7:boxborderw=6:x=8:y=h-th-8`;
	await run('ffmpeg', [
		'-y',
		'-i',
		src,
		'-vf',
		`select=not(mod(n\\,${step})),scale=${width}:-2:flags=lanczos,${dt},tile=${cols}x${rows}`,
		'-frames:v',
		'1',
		out
	]);
	return { count, cols, rows, step, every };
}
