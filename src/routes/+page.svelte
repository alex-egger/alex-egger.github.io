<script lang="ts">
	import Pipeline from '#lib/components/Pipeline.svelte';
	import Row from '#lib/components/Row.svelte';
	import Terminal from '#lib/components/Terminal.svelte';
	import Tour from '#lib/components/Tour.svelte';
	import { notes, formatDate } from '#lib/notes.js';
	import { refinery } from '#lib/refinery.js';
	import { site } from '#lib/site.js';

	// Counted in the repository as it stands; the figures live with the rest of what the page says
	// about refinery.
	const specs = [
		{ value: refinery.tools, suffix: '', label: 'native tools' },
		{ value: refinery.unsafe, suffix: '', label: 'unsafe blocks' },
		{ value: refinery.tests, suffix: '', label: 'tests passing' },
		{ value: refinery.lines, suffix: 'k', label: 'lines of Rust' }
	];

	const facts = [
		{ label: 'Location', value: site.location },
		{ label: 'Languages', value: 'Rust, Python, TypeScript, SQL' },
		{ label: 'Focus', value: 'Agent systems: bounded execution, tool routing, evals' },
		{ label: 'Clearance', value: 'U.S. citizen, eligible for a DoD security clearance' },
		{ label: 'Open to', value: 'AI engineering roles; relocation' }
	];
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta name="theme-color" content="#0b0c0e" />
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
	<meta property="og:image" content="{site.url}/media/refinery-hero.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="refinery’s terminal UI: a tool call waiting above the input box for the user’s answer" />
	<meta name="twitter:image" content="{site.url}/media/refinery-hero.jpg" />
</svelte:head>

<section class="hero grain">
	<div class="wrap pt-10 sm:pt-14">
		<div class="label flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-muted-dark" data-in>
			<p>
				<span class="mr-3 inline-block size-1.5 bg-accent align-[0.125em]" aria-hidden="true"></span>AI
				/ agent engineer
			</p>
			<p class="tabular-nums">39.10° N · 94.58° W</p>
		</div>
		<h1 class="display mt-6" data-decode>
			<span class="block">A language model</span>
			<span class="block">is not a product.</span>
			<span class="block">
				<span class="sm:inline">The system</span>
				<span class="block sm:inline">around it is.</span>
			</span>
		</h1>
		<p class="mt-7 max-w-3xl text-lg leading-relaxed text-muted-dark sm:text-xl" data-in>
			I build that system: typed tool calls, hard budgets, fail-closed approvals. In&nbsp;Python, for
			PlanSmart, a plan-review platform I built as founding engineer. Now in&nbsp;Rust, for
			<a class="link" href={site.refinery}>refinery</a>, my open-source coding agent.
		</p>
		<ul class="label mt-8 flex flex-wrap gap-x-7 gap-y-2" data-in>
			<li><a class="link" href={site.refinery}>refinery on GitHub ↗</a></li>
			<li><a class="link" href="mailto:{site.email}">Email</a></li>
			<li><a class="link" href="/resume/">Résumé</a></li>
		</ul>
	</div>

	<Terminal
		wide
		class="mt-12 sm:mt-16"
		src="/media/refinery-hero.mp4"
		poster="/media/refinery-hero.webp"
		alt="refinery starting in a terminal: the splash resolves, a prompt is typed with an @ mention that offers the files of the workspace, the agent’s first read waits above the input box for an answer, and once it is allowed the agent maps the crate and renders a table."
		caption="refinery · terminal UI · 0:16"
		note="recorded against a scripted stand-in model, not a live session"
	/>
</section>

<section class="wrap pt-10 sm:pt-14" aria-label="refinery, by the numbers">
	<div class="label flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-(--muted)">
		<p>refinery, by the numbers</p>
		<p>as of {refinery.counted}</p>
	</div>
	<ul class="specs mt-4" data-in-children>
		{#each specs as stat (stat.label)}
			<li class="stat">
				<p class="stat-value">
					<span data-count={stat.value} data-suffix={stat.suffix}>{stat.value}{stat.suffix}</span>
				</p>
				<p class="label mt-2 text-(--muted)">{stat.label}</p>
			</li>
		{/each}
	</ul>
</section>

<div class="wrap pb-16 sm:pb-24">
	<Row label="Now" index="01" roomy>
		<div class="prose">
			<p>
				<strong>refinery</strong>, an open-source coding-agent harness in Rust: a terminal UI over
				a streaming agent, sandboxed tools, and swarms whose work lands through a verified merge
				queue. MIT.
			</p>
		</div>

		<ol class="claims mt-6" data-in-children>
			{#each refinery.claims as claim, i (i)}
				<li>
					<span class="index label" aria-hidden="true">0{i + 1}</span>
					<p>{claim}</p>
				</li>
			{/each}
		</ol>

		<p class="mt-5">
			<a class="link" href={refinery.tui}>The terminal UI, in pictures →</a>
		</p>

		<Tour />
	</Row>

	<Row label="Before" index="02" roomy>
		<div class="prose">
			<p>
				<strong>PlanSmart</strong>, which gave building-plan reviewers a first pass: hundreds of
				pages of drawings in, a compliance report out, every finding tied to its page. I was the
				founding engineer, and for most of its life the only one. The code belongs to the
				company. The story doesn’t need it.
			</p>
			<p><a class="link" href="/plansmart/">How PlanSmart worked →</a></p>
		</div>
		<Pipeline />
	</Row>

	<Row label="Writing" index="03">
		<ul class="item-list" data-in-children>
			{#each notes as note (note.slug)}
				<li class="item">
					<span class="label pt-0.5 text-(--muted)">
						<time datetime={note.date}>{formatDate(note.date)}</time>
					</span>
					<span>
						<a class="link font-medium text-(--strong)" href="/notes/{note.slug}/">{note.title}</a>
						<span class="block text-(--muted)">{note.description}</span>
					</span>
				</li>
			{/each}
		</ul>
	</Row>

	<Row label="Facts" index="04">
		<dl class="grid gap-x-8 gap-y-5 sm:grid-cols-2" data-in-children>
			{#each facts as fact (fact.label)}
				<div class="border-t border-(--rule) pt-3">
					<dt class="label text-(--muted)">{fact.label}</dt>
					<dd class="mt-1">{fact.value}</dd>
				</div>
			{/each}
		</dl>
	</Row>
</div>

<!-- Which section is on the page, and how far down. motion.js keeps it true. -->
<aside class="readout" data-readout="00 · Top" aria-hidden="true">
	<p class="label">00 · Top</p>
	<p class="label text-accent">000%</p>
</aside>
