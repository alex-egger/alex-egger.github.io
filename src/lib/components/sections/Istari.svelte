<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import DefinitionGrid from '#lib/components/ui/DefinitionGrid.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import MeasureTable from '#lib/components/ui/MeasureTable.svelte';
	import { site } from '#lib/site.js';

	// What the entry in Selected work does not say: what the measurements found, and what the
	// agent does with them. The table is the repository's own report, and the cells behind it are
	// in its bench-results, which is where a reader can check every figure here.
	const facts = [
		{ label: 'Models measured', value: 'six' },
		{ label: 'Tests', value: '212' },
		{ label: 'Default', value: 'local, with no key' },
		{
			label: 'State',
			value:
				'the agent, the benchmark, the builder and the scheduler are built; a swarm of builders is not'
		}
	];
	const links = [
		{ label: 'istari on GitHub ↗', href: site.istari },
		{ label: 'The raw measurements ↗', href: `${site.istari}/tree/main/bench-results` }
	];

	const columns = [
		{ label: 'model' },
		{ label: 'gate', mono: true },
		{ label: 'out tok/s', numeric: true },
		{ label: 'ttft p50', numeric: true },
		{ label: 'req/min', numeric: true },
		{ label: 'rss GB', numeric: true }
	];
	const rows = [
		{ head: 'lfm2.5-8b-a1b', cells: ['pass', '83.1', '0.20', '8.3', '9.1'] },
		{ head: 'occ-4b', cells: ['pass', '40.0', '0.32', '8.0', '7.2'] },
		{ head: 'qwen3.5-4b', cells: ['pass', '18.8', '0.36', '4.1', '6.9'] },
		{ head: 'qwen3.5-9b', cells: ['pass', '13.8', '0.46', '3.1', '10.8'] },
		{ head: 'qwen3.6-35b-a3b', cells: ['fail', '13.5', '0.27', '2.8', '34.3'] },
		{ head: 'granite-4.2-8b', cells: ['fail', '6.5', '0.43', '2.0', '14.0'] }
	];
	const caption =
		'What the benchmark measured on this machine: a Ryzen AI 9 HX 370 with 12 physical cores, 62.6 GB of RAM and no discrete GPU.';
	const note =
		'The two fail rows failed the tool-calling gate, which is why their weights are no longer kept. The lfm2.5 row is flagged by the harness: that model reasons unconditionally, so that cell measured reasoning tokens rather than an artifact.';
</script>

<Row label="istari" index="05">
	<div class="prose">
		<p>
			Twenty-four threads is about thirteen times slower than twelve on this laptop, so the thread
			count defaults to physical cores. One four-slot server beats two-by-two and four-by-one by two
			to three times at equal load, so a swarm is one wide instance rather than many narrow ones. A
			three-thousand-token prompt costs about twenty seconds cold and a fraction of one cached, so
			the charter is byte-identical on every step. And six eight-kilobyte reads overflow an
			8192-token slot, so a read defaults to two.
		</p>
		<p>
			The agent reports through a typed artifact rather than prose. The report is a tool call, so
			the same capability that reads a file also produces the answer, and it arrives as a validated
			model instead of something to be parsed. Parsing is not validating: a separate validator
			decides, and it does not trust the model. Every path the report cites has to exist and stay
			inside the repository root, and the tool-call budget is enforced by the harness rather than by
			hoping the model stops.
		</p>
		<p>
			The builder is the same loop with a charter that permits change. It works in a git worktree of
			its own, and its account of what it changed is checked against what git sees before anything
			is committed, so a report that overstates or understates the diff fails. Only a passing
			verdict is committed, only a committed branch is queued, and the queue merges into a scratch
			branch of its own: your checkout and main are never moved.
		</p>
		<p>
			Local is the default and needs no key; OpenAI and Anthropic run through the same code path.
			The benchmark suite runs against a fake server whose timings are known, so it asserts that the
			harness reports what the server did rather than what the client hoped for.
		</p>
	</div>
	<MeasureTable {caption} {columns} {rows} {note} />
	<div class="mt-6">
		<DefinitionGrid items={facts} />
	</div>
	<div class="mt-5">
		<LinkList {links} />
	</div>
</Row>
