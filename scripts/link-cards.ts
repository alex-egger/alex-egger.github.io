/*
 * The picture a link preview shows for a page, one per page, written to static/media as
 * preview-<page>.jpg at 1200 by 630. A chat window or a mail client shows it a few hundred pixels
 * wide, where a capture of the page's first screen is a dark rectangle with a scrollbar in it. A
 * card is therefore a headline in the site's own type over a picture the site already has, sized
 * to be read at that width.
 *
 *   npm run cards
 *
 * Each card is one HTML file in a scratch folder, photographed with headless Chromium and written
 * as JPEG. The faces and the pictures are read from the repository, so a card is rebuilt whenever
 * its headline changes, and nothing on it depends on how the page looks that day.
 *
 * Needs chromium and ffmpeg on the path.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const width = 1200;
const height = 630;

type Layout = 'over' | 'above';

type Card = {
	page: string;
	tag: string;
	head: string;
	line?: string;
	picture: string;
	/** Where the picture is: behind the type, or in a strip under it. */
	layout: Layout;
	/** The picture's focal point, as object-position writes it. */
	position?: string;
	/** What is laid over the picture for the type to sit on. */
	scrim: string;
	/** The headline's size in pixels. Long headlines take a smaller one. */
	size?: number;
};

const dim =
	'rgb(5 5 6 / 0.94) 0%, rgb(5 5 6 / 0.8) 30%, rgb(5 5 6 / 0.26) 64%, rgb(5 5 6 / 0.38) 100%';

const cards: Card[] = [
	{
		page: 'home',
		tag: 'Alexander Egger · AI / agent engineer',
		head: 'I build agent harnesses.<br>The model is the easy part.',
		picture: 'refinery-demo-poster.webp',
		layout: 'above',
		// The take's skyline and nothing of its status table or prompt line.
		position: '50% 58%',
		scrim: 'linear-gradient(180deg, #050506 0%, rgb(5 5 6 / 0) 22%)',
		size: 84
	},
	{
		page: 'refinery',
		tag: 'Write-up',
		head: 'How refinery works',
		line: 'A coding agent that runs in your terminal, on your own machine.',
		picture: 'refinery-at-dusk-poster.webp',
		layout: 'over',
		position: '50% 42%',
		scrim: `linear-gradient(180deg, ${dim})`
	},
	{
		page: 'plansmart',
		tag: 'Write-up',
		head: 'How PlanSmart worked',
		line: 'A GovTech platform for building plans, and review was only part of it.',
		picture: 'plans-read-by-a-lime-light-poster.webp',
		layout: 'over',
		position: '50% 45%',
		scrim: `linear-gradient(180deg, ${dim})`
	},
	{
		page: 'resume',
		tag: 'Résumé',
		head: 'Alexander Egger',
		line: 'AI / agent engineer, Rust and Python. Kansas City, U.S. citizen.',
		picture: 'why-band-workstation.webp',
		layout: 'over',
		position: '62% 50%',
		scrim: `linear-gradient(180deg, ${dim})`
	}
];

const file = (...parts: string[]) => pathToFileURL(path.join(root, ...parts)).href;

function face(name: 'geist' | 'geist-mono'): string {
	return file(
		'node_modules',
		`@fontsource-variable/${name}`,
		'files',
		`${name}-latin-wght-normal.woff2`
	);
}

function page(card: Card): string {
	const picture = file('static', 'media', card.picture);
	const position = card.position ?? '50% 50%';
	// Under "above", the picture fills a strip from the top of the card down past its foot, and the
	// card's own height shows the part of it the focal point picks.
	const box =
		card.layout === 'over'
			? 'inset: 0;'
			: `left: 0; right: 0; top: ${height * 0.5}px; height: ${height * 0.5}px;`;
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
	@font-face { font-family: 'Geist Variable'; src: url('${face('geist')}'); font-weight: 100 900; }
	@font-face { font-family: 'Geist Mono Variable'; src: url('${face('geist-mono')}'); font-weight: 100 900; }
	html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: #050506; }
	.card { position: relative; width: ${width}px; height: ${height}px; color: #ffffff; font-family: 'Geist Variable', sans-serif; }
	.picture { position: absolute; ${box} background: url('${picture}') no-repeat; background-size: cover; background-position: ${position}; }
	.scrim { position: absolute; ${box} background: ${card.scrim}; }
	.type { position: absolute; left: 72px; top: 58px; width: ${width - 144}px; }
	.tag { font-family: 'Geist Mono Variable', monospace; font-size: 24px; font-weight: 500; line-height: 1.5; letter-spacing: 0.12em; text-transform: uppercase; color: #a2a8b2; }
	.tag::before { content: '['; margin-right: 0.4em; color: rgb(162 168 178 / 0.5); }
	.tag::after { content: ']'; margin-left: 0.4em; color: rgb(162 168 178 / 0.5); }
	.head { margin: 26px 0 0; font-size: ${card.size ?? 100}px; font-weight: 600; line-height: 1.05; letter-spacing: -0.035em; text-wrap: balance; }
	.line { margin: 24px 0 0; max-width: 840px; font-size: 34px; line-height: 1.35; color: #c9cdd4; text-wrap: balance; }
</style>
</head>
<body>
	<div class="card">
		<div class="picture"></div>
		<div class="scrim"></div>
		<div class="type">
			<div class="tag">${card.tag}</div>
			<div class="head">${card.head}</div>
			${card.line ? `<div class="line">${card.line}</div>` : ''}
		</div>
	</div>
</body>
</html>
`;
}

const scratch = await mkdtemp(path.join(tmpdir(), 'link-cards-'));
try {
	for (const card of cards) {
		const html = path.join(scratch, `${card.page}.html`);
		const shot = path.join(scratch, `${card.page}.png`);
		const out = path.join(root, 'static', 'media', `preview-${card.page}.jpg`);
		await writeFile(html, page(card));
		await run('chromium', [
			'--headless=new',
			'--no-sandbox',
			'--hide-scrollbars',
			'--window-size=1200,630',
			`--user-data-dir=${path.join(scratch, 'profile')}`,
			'--virtual-time-budget=5000',
			'--run-all-compositor-stages-before-draw',
			`--screenshot=${shot}`,
			pathToFileURL(html).href
		]);
		await run('ffmpeg', [
			'-y',
			'-loglevel',
			'error',
			'-i',
			shot,
			'-q:v',
			'3',
			'-map_metadata',
			'-1',
			out
		]);
		console.log(`${path.basename(out)}  ${(await stat(out)).size} bytes`);
	}
} finally {
	await rm(scratch, { recursive: true, force: true });
}
