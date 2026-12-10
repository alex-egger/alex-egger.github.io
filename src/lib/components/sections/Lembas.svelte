<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import DefinitionGrid from '#lib/components/ui/DefinitionGrid.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import MeasureTable from '#lib/components/ui/MeasureTable.svelte';
	import { site } from '#lib/site.js';

	// What the entry in Selected work does not say: what the answer is for, what it costs, and
	// what the crate refuses to do. The figures are the repository's own, and the table is the
	// repository's table: nine tools, the bytes each answer costs, and the bytes the command a
	// person would reach for prints.
	const facts = [
		{ label: 'Tools', value: 'nine, over /proc and /sys' },
		{ label: 'Tests', value: '62' },
		{ label: 'Licence', value: 'MIT' },
		{ label: 'State', value: 'lembas-machine works; the other crates are typed stubs' }
	];
	const links = [
		{ label: 'lembas on GitHub ↗', href: site.lembas },
		{ label: 'What an answer costs ↗', href: `${site.lembas}#what-an-answer-costs` },
		{ label: 'Known gaps ↗', href: `${site.lembas}#known-gaps` }
	];

	const columns = [
		{ label: 'tool' },
		{ label: 'answer', numeric: true },
		{ label: 'the usual way to ask', mono: true },
		{ label: 'its bytes', numeric: true }
	];
	const rows = [
		{ head: 'cpu_info', cells: ['236', 'lscpu', '3996'] },
		{ head: 'batteries', cells: ['313', 'upower -i …', '1059'] },
		{ head: 'cpu_usage, one number', cells: ['58', 'vmstat 1 2 | tail -1', '84'] },
		{ head: 'disk', cells: ['880', 'df -h', '1051'] },
		{ head: 'memory', cells: ['224', 'free -b', '207'] },
		{ head: 'sockets', cells: ['3251', 'ss -lntup', '2774'] },
		{ head: 'machine_info', cells: ['323', 'uname -a + ten DMI fields', '213'] },
		{ head: 'load', cells: ['124', 'uptime; nproc', '67'] },
		{
			head: 'top_processes',
			cells: ['1012', 'ps -eo pid,comm,pcpu,rss --sort=-pcpu | head -11', '395']
		}
	];
	const caption =
		'What an answer costs, in bytes: measured on a 24-thread laptop over stdio, default arguments, one response each.';
	const note = 'The shell column is raw stdout from the command a person would reach for.';
</script>

<Row label="lembas" index="04">
	<div class="prose">
		<p>
			A tool result is not printed for a person with a scrollbar: it goes into a context window, and
			every byte of it is budget the model cannot spend on the question it was asked. lembas treats
			the answer as the product. Every tool reads <code>/proc</code>, <code>/proc/net</code>
			or <code>/sys</code>, or asks the kernel directly, so there is nothing to inject into, no
			output format to be surprised by, and no dependency on whether <code>ps</code> or
			<code>df</code> happen to be installed. Arguments and answers are both structs, so a host knows
			the shape of an answer before it asks for one.
		</p>
		<p>
			Every answer has a ceiling, and says what it left out. This machine’s processors have 166
			capability flags; <code>cpu_info</code> returns 32 of them and reports the other 134 as omitted.
			A model that needs the rest can ask for it.
		</p>
		<p>
			Read-only is a property of the code rather than a promise: there is no <code>Command</code>,
			no <code>exec</code> and no write path in the crate, and no tool spawns a process.
			<code>machine_info</code> reports the kernel and the firmware and never a serial number, a UUID
			or the hostname, and a test fails if anyone adds one.
		</p>
		<p>
			The budget is not an attempt to beat a well-chosen command. Four of the nine answers come out
			smaller than the shell equivalent and five do not. It is there so that an answer cannot grow
			without the model being told what it lost.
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
