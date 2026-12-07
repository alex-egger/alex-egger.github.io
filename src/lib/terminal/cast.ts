// An asciinema v2 cast: a terminal's output, kept with its timing. `o` is what the program wrote,
// `i` a key the script pressed, and `m` a marker: a call waiting for an answer, or the end.
// The casts in static/casts were recorded from refinery itself; see the site's README.

export type Marker = { name: 'approval' | 'end'; text?: string };

export type CastEvent =
	| { t: number; kind: 'o'; data: string }
	| { t: number; kind: 'i'; data: string }
	| { t: number; kind: 'm'; data: Marker };

export type Cast = { width: number; height: number; title: string; events: CastEvent[] };

export function parseCast(text: string): Cast {
	const lines = text.split('\n');
	const head = JSON.parse(lines[0]) as { width: number; height: number; title?: string };
	const events: CastEvent[] = [];
	for (const line of lines.slice(1)) {
		if (!line) continue;
		const [t, kind, data] = JSON.parse(line) as [number, CastEvent['kind'], string | Marker];
		events.push({ t, kind, data } as CastEvent);
	}
	return { width: head.width, height: head.height, title: head.title ?? '', events };
}

// A cast as it is stored: gzip, under a name no host recognises, so that every host sends it as it
// is. Some open gzip on the way through all the same, so what is done here depends on the bytes.
export async function loadCast(url: string): Promise<Cast> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	const bytes = new Uint8Array(await response.arrayBuffer());
	const text = bytes[0] === 0x1f && bytes[1] === 0x8b ? await gunzip(bytes) : new TextDecoder().decode(bytes);
	return parseCast(text);
}

async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
	if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot open gzip');
	const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
	return new Response(stream).text();
}
