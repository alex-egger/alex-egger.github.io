// A page in plain headless Chromium, held over the debugging protocol.
// Moved from /home/seneca/Videos/site-film/tools/map/cdp.mjs (which adapted the
// top-level cdp.mjs for the tools: fewer knobs, a random debugging port in
// 20000..40000 with collision retry, and a watchdog so a wedged protocol call
// fails loudly instead of hanging the render). One thing changed here: the
// scratch profiles are kept under film/.work/cdp, next to the rest of the film
// system's work, instead of the system's temporary directory.
//   import { open } from './lib/page.mjs';
//   const page = await open(url, { width, height, dpr, tmp });
//   await page.evaluate('document.title');  await page.shot('out.png');
//   await page.close();
// Set CDPMJS_TRACE=<path> to log every protocol message to that file.
import { spawn } from 'node:child_process';
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROMIUM = '/usr/sbin/chromium';
const CALL_TIMEOUT_MS = 30000;
// The profiles are scratch, so they sit in the work folder this module belongs to.
const DEFAULT_TMP = join(dirname(fileURLToPath(import.meta.url)), '..', '.work', 'cdp');

// A port nobody is listening on, found by binding it and letting go at once.
// There is a small race (someone may grab it before Chromium does), so the
// caller retries with a fresh port if the debug endpoint never comes up.
async function freePort() {
	for (;;) {
		const port = 20000 + Math.floor(Math.random() * 20001);
		const free = await new Promise((done) => {
			const srv = net.createServer();
			srv.once('error', () => done(false));
			srv.once('listening', () => srv.close(() => done(true)));
			srv.listen(port, '127.0.0.1');
		});
		if (free) return port;
	}
}

export async function open(url, { width = 1920, height = 1080, dpr = 1, tmp } = {}) {
	const wait = (ms) => new Promise((done) => setTimeout(done, ms));
	const trace = process.env.CDPMJS_TRACE;
	const note = (m) => {
		if (trace) appendFileSync(trace, (Date.now() % 1000000) + ' ' + m + '\n');
	};

	let chromium;
	let profile;
	let version;
	// Up to three tries: the only expected failure is the port race above.
	for (let attempt = 0; ; attempt++) {
		const port = await freePort();
		profile = mkdtempSync(join(tmp ?? DEFAULT_TMP, 'cdp-'));
		chromium = spawn(
			CHROMIUM,
			[
				'--headless=new',
				'--no-sandbox',
				`--remote-debugging-port=${port}`,
				`--user-data-dir=${profile}`,
				`--window-size=${width},${height}`,
				'--hide-scrollbars',
				// Screenshots are burned into video, so colours must not drift.
				'--force-color-profile=srgb',
				'about:blank'
			],
			{ stdio: 'ignore' }
		);
		note(`spawn attempt ${attempt} pid=${chromium.pid} port=${port}`);
		for (let i = 0; i < 100 && !version; i++) {
			try {
				version = await (
					await fetch(`http://127.0.0.1:${port}/json/version`, {
						signal: AbortSignal.timeout(2000)
					})
				).json();
			} catch {
				await wait(100);
			}
		}
		if (version) break;
		note(`no debug endpoint on ${port}; retrying`);
		chromium.kill('SIGKILL');
		rmSync(profile, { recursive: true, force: true });
		await wait(300);
		if (attempt >= 2) throw new Error('could not start headless Chromium on a free port');
	}

	let next = 0;
	const waiting = new Map();
	// Event handlers get pushed here and are routed by the single dispatcher
	// below. One dispatcher, attached before any traffic, is the pattern the
	// original driver uses; late addEventListener registrations proved
	// unreliable for events on this Chromium build, so nothing else listens
	// directly on the socket.
	const listeners = [];
	const send = (method, params = {}, sessionId) =>
		new Promise((resolve, reject) => {
			const id = ++next;
			const timer = setTimeout(() => {
				waiting.delete(id);
				reject(new Error(`DevTools call timed out: ${method} (id ${id})`));
			}, CALL_TIMEOUT_MS);
			waiting.set(id, {
				resolve: (v) => {
					clearTimeout(timer);
					note(`<- ${method} ok`);
					resolve(v);
				},
				reject: (e) => {
					clearTimeout(timer);
					reject(e);
				}
			});
			note(`-> ${method} (id ${id})`);
			socket.send(JSON.stringify({ id, method, params, sessionId }));
		});

	const socket = new WebSocket(version.webSocketDebuggerUrl);
	await new Promise((done) => socket.addEventListener('open', done, { once: true }));
	socket.addEventListener('message', (event) => {
		const message = JSON.parse(event.data);
		if (message.id && waiting.has(message.id)) {
			const { resolve, reject } = waiting.get(message.id);
			waiting.delete(message.id);
			if (message.error) reject(new Error(message.error.message));
			else resolve(message.result);
		} else if (message.method) {
			note(`ev ${message.method} sid=${message.sessionId ?? 'none'}`);
			for (const listener of listeners) listener(message);
		}
	});

	const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
	const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
	const call = (method, params) => send(method, params, sessionId);
	await call('Emulation.setDeviceMetricsOverride', {
		width,
		height,
		deviceScaleFactor: dpr,
		mobile: false
	});
	await call('Emulation.setFocusEmulationEnabled', { enabled: true });
	await call('Page.enable');
	const loaded = () =>
		new Promise((done, fail) => {
			const timer = setTimeout(() => fail(new Error('page load event never arrived')), 15000);
			listeners.push((message) => {
				if (message.method === 'Page.loadEventFired' && message.sessionId === sessionId) {
					clearTimeout(timer);
					done();
				}
			});
		});
	const goto = async (target) => {
		const done = loaded();
		await call('Page.navigate', { url: target });
		await done;
	};
	if (url) await goto(url);

	const evaluate = async (expression) => {
		const { result, exceptionDetails } = await call('Runtime.evaluate', {
			expression,
			awaitPromise: true,
			returnByValue: true
		});
		if (exceptionDetails) {
			throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
		}
		return result.value;
	};
	const shot = async (out) => {
		const { data } = await call('Page.captureScreenshot', { format: 'png' });
		writeFileSync(out, Buffer.from(data, 'base64'));
	};
	const close = async () => {
		try {
			await send('Browser.close');
		} catch {
			// It is already going.
		}
		chromium.kill('SIGKILL');
		socket.close();
		await wait(300);
		rmSync(profile, { recursive: true, force: true });
	};

	return { call, evaluate, wait, shot, goto, close, pid: chromium.pid };
}
