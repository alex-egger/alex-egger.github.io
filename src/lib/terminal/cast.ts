// An asciinema v2 cast: a terminal's output, kept with its timing. `o` is what the program wrote,
// `i` a key the script pressed, and `m` a marker: a call waiting for an answer, or the end.
// The casts in static/casts were recorded from refinery itself; see the site's README.

export type Marker = { name: 'approval' | 'end'; text?: string };

export type CastEvent =
	| { t: number; kind: 'o'; data: string }
	| { t: number; kind: 'i'; data: string }
	| { t: number; kind: 'm'; data: Marker };

export type Cast = { width: number; height: number; title: string; events: CastEvent[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

function isMarker(data: unknown): data is Marker {
	if (!isRecord(data)) return false;
	return (
		(data.name === 'approval' || data.name === 'end') &&
		(data.text === undefined || typeof data.text === 'string')
	);
}

// A line of a cast is `[time, kind, data]`. It comes off the wire, so it is checked rather than
// taken on trust; a line that is not one is left out.
function toEvent(line: string): CastEvent | undefined {
	const parsed: unknown = JSON.parse(line);
	if (!Array.isArray(parsed)) return undefined;
	const [t, kind, data]: unknown[] = parsed;
	if (typeof t !== 'number') return undefined;
	if (kind === 'm' && isMarker(data)) return { t, kind, data };
	if (kind === 'o' && typeof data === 'string') return { t, kind, data };
	if (kind === 'i' && typeof data === 'string') return { t, kind, data };
	return undefined;
}

export function parseCast(text: string): Cast {
	const lines = text.split('\n');
	const head: unknown = JSON.parse(lines[0]);
	if (!isRecord(head) || typeof head.width !== 'number' || typeof head.height !== 'number') {
		throw new Error('this is not an asciinema v2 cast');
	}
	const events: CastEvent[] = [];
	for (const line of lines.slice(1)) {
		if (!line) continue;
		const event = toEvent(line);
		if (event) events.push(event);
	}
	return {
		width: head.width,
		height: head.height,
		title: typeof head.title === 'string' ? head.title : '',
		events
	};
}

// A cast as it is stored: gzip, under a name no host recognises, so that every host sends it as it
// is. Some open gzip on the way through all the same, so what is done here depends on the bytes.
export async function loadCast(url: string): Promise<Cast> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	const bytes = new Uint8Array(await response.arrayBuffer());
	const text =
		bytes[0] === 0x1f && bytes[1] === 0x8b ? await gunzip(bytes) : new TextDecoder().decode(bytes);
	return parseCast(text);
}

async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
	if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot open gzip');
	const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
	return new Response(stream).text();
}
