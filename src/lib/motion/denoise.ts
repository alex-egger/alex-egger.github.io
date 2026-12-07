// The pixels of a picture held in noise. Each pixel settles when the progress passes its moment;
// the moments are spread over the picture by a slow, uneven field, so that it resolves in patches
// the way a diffusion model's last step does, rather than as one flat fade.

export type Pointer = { x: number; y: number; radius: number };

export class Denoise {
	private readonly order: Float32Array;
	private readonly noise: Uint8ClampedArray;
	private readonly screen: ImageData;

	constructor(
		private readonly ctx: CanvasRenderingContext2D,
		private readonly picture: ImageData
	) {
		const { width, height } = picture;
		const count = width * height;
		this.screen = ctx.createImageData(width, height);
		this.noise = new Uint8ClampedArray(count * 4);
		this.order = new Float32Array(count);
		this.stir();

		// A coarse field of random values, read between its points, gives each pixel its moment.
		const grid = 7;
		const cells = Float32Array.from({ length: (grid + 1) * (grid + 1) }, () => Math.random());
		const at = (i: number, j: number) => cells[j * (grid + 1) + i];
		const ease = (t: number) => t * t * (3 - 2 * t);
		for (let y = 0; y < height; y++) {
			const gy = (y / height) * grid;
			const j = Math.min(grid - 1, Math.floor(gy));
			const fy = ease(gy - j);
			for (let x = 0; x < width; x++) {
				const gx = (x / width) * grid;
				const i = Math.min(grid - 1, Math.floor(gx));
				const fx = ease(gx - i);
				const top = at(i, j) * (1 - fx) + at(i + 1, j) * fx;
				const bottom = at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx;
				const field = top * (1 - fy) + bottom * fy;
				const jitter = (Math.random() - 0.5) * 0.3;
				this.order[y * width + x] = Math.min(1, Math.max(0, field + jitter));
			}
		}
	}

	// New noise everywhere, for a shimmer while the picture is still mostly noise.
	stir() {
		for (let i = 0; i < this.noise.length; i += 4) {
			const level = (Math.random() * 255) | 0;
			this.noise[i] = level;
			this.noise[i + 1] = level;
			this.noise[i + 2] = level;
			this.noise[i + 3] = 255;
		}
	}

	draw(progress: number, pointer: Pointer | null) {
		const { width, height } = this.picture;
		const out = this.screen.data;
		const picture = this.picture.data;
		const noise = this.noise;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const i = y * width + x;
				let howFar = progress;
				if (pointer) {
					const dx = x - pointer.x;
					const dy = y - pointer.y;
					const near = 1 - Math.sqrt(dx * dx + dy * dy) / pointer.radius;
					if (near > howFar) howFar = near;
				}
				// A soft edge over the last of the way in.
				let blend = (howFar - this.order[i] + 0.12) / 0.12;
				blend = blend < 0 ? 0 : blend > 1 ? 1 : blend;
				const o = i * 4;
				out[o] = noise[o] + (picture[o] - noise[o]) * blend;
				out[o + 1] = noise[o + 1] + (picture[o + 1] - noise[o + 1]) * blend;
				out[o + 2] = noise[o + 2] + (picture[o + 2] - noise[o + 2]) * blend;
				out[o + 3] = 255;
			}
		}
		this.ctx.putImageData(this.screen, 0, 0);
	}
}
