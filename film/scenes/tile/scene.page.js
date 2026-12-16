// The tile scene's page: the cells of one 8-bit tile drawn as hard blocks, in
// the middle of what the safe area leaves of the frame, with the glow the
// site's tiles carry, the chain header over it with the step lit, and the
// cue's line under it (the foot readout too, when the cue asks for one).
// The plan arrives on F.plan before prep runs; prep decodes the frames and
// builds the canvas and the furniture once; render(t) is a pure function of
// time and draws a frame only when the frame index changes.
//
// The glow is the one make-strip.py gave the site's tiles, on the grid instead
// of on the whole picture: each cell put through the same curve (the plan
// carries the table ffmpeg draws), a gaussian blur of the same width in cells
// (its sigma of 9 px over blocks of 8 px is 1.125 cells, at every size the
// site's tiles come), then screened over the blocks at the same opacity.
'use strict';

(function () {
	const F = window.F;
	// make-strip.py's blend=all_mode=screen:all_opacity=0.6 and gblur=sigma=9
	// over blocks of 8 px.
	const GLOW_OPACITY = 0.6;
	const GLOW_SIGMA = 9 / 8;
	const GLOW_TAPS = 4; // cells each side, near four sigmas
	// What the furniture takes above and below the tile: the chain header's line
	// above, and below either the foot readout's 60 px and its margin, or the
	// cue's line and its margins, or a plain margin.
	const ABOVE = 88;
	const readoutBelow = 76;
	const lineBelow = 80;
	const plainBelow = 32;

	let PLAN = null;
	let FRAMES = []; // one Uint8ClampedArray of rgba cells a frame
	let GW = 0;
	let GH = 0;
	let X = 0;
	let Y = 0;
	let BLOCK = 1;
	let mainCtx = null;
	let gridCtx = null;
	let glowCtx = null;
	let gridImage = null;
	let glowImage = null;
	let kernel = null;
	let RGB = []; // the plan's rgb cells a frame, for the glow
	let passed = null; // the cells through the curve
	let across = null; // ... then blurred along the rows
	let chain = null;
	let chainAt = [];
	let readout = null;
	let shown = -1;

	function base64Bytes(text) {
		const bin = atob(text);
		const bytes = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
		return bytes;
	}

	// The blur's weights, once: a gaussian that adds up to one.
	function makeKernel() {
		const k = [];
		let sum = 0;
		for (let d = -GLOW_TAPS; d <= GLOW_TAPS; d++) {
			const w = Math.exp(-(d * d) / (2 * GLOW_SIGMA * GLOW_SIGMA));
			k.push(w);
			sum += w;
		}
		return k.map((w) => w / sum);
	}

	// The glow of one frame of cells, written to the glow canvas.
	function glow(cells) {
		const n = GW * GH;
		const table = PLAN.curve;
		for (let i = 0, j = 0; i < n; i++, j += 3) {
			passed[j] = table[cells[j]];
			passed[j + 1] = table[cells[j + 1]];
			passed[j + 2] = table[cells[j + 2]];
		}
		// Along each row, then down each column. A cell beyond the edge is the
		// one at the edge, as ffmpeg's gblur smears them.
		for (let y = 0; y < GH; y++) {
			for (let x = 0; x < GW; x++) {
				let r = 0;
				let g = 0;
				let b = 0;
				for (let d = -GLOW_TAPS; d <= GLOW_TAPS; d++) {
					const xx = F.clamp(x + d, 0, GW - 1);
					const w = kernel[d + GLOW_TAPS];
					const j = (y * GW + xx) * 3;
					r += w * passed[j];
					g += w * passed[j + 1];
					b += w * passed[j + 2];
				}
				const j = (y * GW + x) * 3;
				across[j] = r;
				across[j + 1] = g;
				across[j + 2] = b;
			}
		}
		const data = glowImage.data;
		for (let y = 0; y < GH; y++) {
			for (let x = 0; x < GW; x++) {
				let r = 0;
				let g = 0;
				let b = 0;
				for (let d = -GLOW_TAPS; d <= GLOW_TAPS; d++) {
					const yy = F.clamp(y + d, 0, GH - 1);
					const w = kernel[d + GLOW_TAPS];
					const j = (yy * GW + x) * 3;
					r += w * across[j];
					g += w * across[j + 1];
					b += w * across[j + 2];
				}
				const i = y * GW + x;
				data[i * 4] = Math.round(r);
				data[i * 4 + 1] = Math.round(g);
				data[i * 4 + 2] = Math.round(b);
				data[i * 4 + 3] = 255;
			}
		}
	}

	// One frame of the tile on the main canvas: the blocks, hard, then the glow
	// screened over them.
	function draw(i) {
		gridImage.data.set(FRAMES[i]);
		gridCtx.putImageData(gridImage, 0, 0);
		glow(RGB[i]);
		glowCtx.putImageData(glowImage, 0, 0);
		const w = GW * BLOCK;
		const h = GH * BLOCK;
		mainCtx.globalCompositeOperation = 'source-over';
		mainCtx.globalAlpha = 1;
		mainCtx.clearRect(0, 0, F.W, F.H);
		mainCtx.imageSmoothingEnabled = false;
		mainCtx.drawImage(gridCtx.canvas, X, Y, w, h);
		mainCtx.imageSmoothingEnabled = true;
		mainCtx.imageSmoothingQuality = 'high';
		mainCtx.globalCompositeOperation = 'screen';
		mainCtx.globalAlpha = GLOW_OPACITY;
		mainCtx.drawImage(glowCtx.canvas, X, Y, w, h);
		mainCtx.globalCompositeOperation = 'source-over';
		mainCtx.globalAlpha = 1;
	}

	window.prep = function () {
		PLAN = F.plan;
		GW = PLAN.grid[0];
		GH = PLAN.grid[1];
		// The plan's frames are rgb, three bytes a cell; an ImageData wants four.
		const all = base64Bytes(PLAN.pixels);
		const cells = GW * GH;
		FRAMES = [];
		for (let i = 0; i < PLAN.frames; i++) {
			const rgba = new Uint8ClampedArray(cells * 4);
			for (let c = 0, j = 0, k = 0; c < cells; c++, j += 3, k += 4) {
				rgba[k] = all[i * cells * 3 + j];
				rgba[k + 1] = all[i * cells * 3 + j + 1];
				rgba[k + 2] = all[i * cells * 3 + j + 2];
				rgba[k + 3] = 255;
			}
			FRAMES.push(rgba);
			RGB.push(all.subarray(i * cells * 3, (i + 1) * cells * 3));
		}

		// The largest whole number of pixels a cell can be and still stand in
		// what the safe area leaves, between the furniture above and below.
		const top = F.frame.top;
		const bottom = F.frame.bottom;
		const below = PLAN.readout ? readoutBelow : PLAN.caption !== null ? lineBelow : plainBelow;
		BLOCK = Math.max(1, Math.floor(Math.min(F.W / GW, (F.H - top - bottom - ABOVE - below) / GH)));
		const w = GW * BLOCK;
		const h = GH * BLOCK;
		X = Math.floor((F.W - w) / 2);
		Y = top + ABOVE + Math.floor((F.H - top - bottom - ABOVE - below - h) / 2);

		const stage = F.stage;
		stage.style.background = F.INK;
		document.head.insertAdjacentHTML(
			'beforeend',
			`<style>
.tile-line {
  position: absolute; left: 0; right: 0;
  font-family: '${F.FONT}'; font-size: 26px; font-weight: 500;
  letter-spacing: 0.12em; text-transform: uppercase; text-align: center; white-space: nowrap;
  color: ${F.PAPER};
}
</style>`
		);

		// The grain first, so the tile lies clean over it as it lies on the site,
		// and the furniture stands over both.
		F.grain(stage);
		const main = document.createElement('canvas');
		main.width = F.W;
		main.height = F.H;
		main.style.position = 'absolute';
		main.style.left = '0';
		main.style.top = '0';
		stage.appendChild(main);
		mainCtx = main.getContext('2d');
		const grid = document.createElement('canvas');
		grid.width = GW;
		grid.height = GH;
		gridCtx = grid.getContext('2d');
		const glowCanvas = document.createElement('canvas');
		glowCanvas.width = GW;
		glowCanvas.height = GH;
		glowCtx = glowCanvas.getContext('2d');
		gridImage = gridCtx.createImageData(GW, GH);
		glowImage = glowCtx.createImageData(GW, GH);
		kernel = makeKernel();
		const cells3 = GW * GH * 3;
		passed = new Float32Array(cells3);
		across = new Float32Array(cells3);

		if (PLAN.caption !== null) {
			const line = F.div('tile-line', stage);
			line.textContent = PLAN.caption;
			line.style.top = Y + GH * BLOCK + 24 + 'px';
		}
		chain = F.chain(stage, PLAN.chain);
		// The lit step is lit from the first frame: the steps before it are
		// past, the ones after it are still to come.
		chainAt = PLAN.chain.map((unused, i) => (i <= PLAN.step ? -1 : PLAN.seconds + 1));
		if (PLAN.readout) readout = F.readout(stage, PLAN.readout);
		return true;
	};

	window.render = function (t) {
		const i = Math.min(PLAN.total - 1, Math.floor(t * PLAN.fps + 1e-6));
		const held = Math.min(i, FRAMES.length - 1);
		if (held !== shown) {
			draw(held);
			shown = held;
		}
		chain.update(t, chainAt);
		if (readout) readout.update(t, PLAN.seconds);
	};
})();
