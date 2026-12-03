<script lang="ts">
	import Row from '#lib/components/Row.svelte';
	import { notes, formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';

	// The three things worth knowing about refinery, in the résumé's words.
	const refinery = [
		'A streaming multi-turn loop with typed tool arguments, bounded turns, and rate-limit recovery that resumes from the last completed tool result.',
		'A fail-closed approval broker for shell commands, process-group kill and output caps, secret-path refusal, and turn, token and dollar budgets.',
		'Git-worktree-native swarms, dependency-aware task DAGs dispatched in path-disjoint waves, and a verified merge queue that fast-forwards only from a clean host.'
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
	<meta property="og:title" content={site.title} />
	<meta property="og:description" content={site.description} />
</svelte:head>

<!-- The demo of the terminal UI goes in this band later. -->
<section class="bg-ink text-paper">
	<div class="wrap pb-14 pt-10 sm:pb-20 sm:pt-16">
		<p class="label text-accent">AI / agent engineer · {site.location}</p>
		<h1 class="mt-5 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
			<span class="block text-balance">A language model is not a product.</span>
			<span class="block text-balance">The system around it is.</span>
		</h1>
		<p class="mt-6 max-w-2xl text-lg leading-relaxed text-muted-dark">
			I build that system: typed tool calls, hard budgets, fail-closed approvals. In&nbsp;Python, for
			PlanSmart, a plan-review platform I built as founding engineer. Now in&nbsp;Rust, for
			<a class="link" href={site.refinery}>refinery</a>, my open-source coding agent.
		</p>
		<ul class="label mt-8 flex flex-wrap gap-x-7 gap-y-2">
			<li><a class="link" href={site.refinery}>refinery on GitHub ↗</a></li>
			<li><a class="link" href="mailto:{site.email}">Email</a></li>
			<li><a class="link" href="/resume/">Résumé</a></li>
		</ul>
	</div>
</section>

<div class="wrap pb-16 sm:pb-24">
	<Row label="Now">
		<div class="prose">
			<p>
				<strong>refinery</strong>, an open-source coding-agent harness in Rust: a terminal UI over
				a streaming agent, sandboxed tools, and swarms whose work lands through a verified merge
				queue. MIT.
			</p>
			<ul>
				{#each refinery as claim}
					<li>{claim}</li>
				{/each}
			</ul>
			<p>
				<a
					class="link"
					href="https://github.com/alex-egger/refinery/blob/main/docs/TUI.md"
				>
					The terminal UI, in pictures
				</a>
			</p>
		</div>
	</Row>

	<Row label="Before">
		<div class="prose">
				<p>
					<strong>PlanSmart</strong>, which gave building-plan reviewers a first pass: hundreds of
					pages of drawings in, a compliance report out, every finding tied to its page. I was the
					founding engineer, and for most of its life the only one. The code belongs to the
					company. The story doesn’t need it.
				</p>
			<p><a class="link" href="/plansmart/">How PlanSmart worked →</a></p>
		</div>
	</Row>

	<Row label="Writing">
		<ul class="item-list">
			{#each notes as note (note.slug)}
				<li class="item">
					<span class="label pt-0.5 text-muted">
						<time datetime={note.date}>{formatDate(note.date)}</time>
					</span>
					<span>
						<a class="link font-medium text-ink" href="/notes/{note.slug}/">{note.title}</a>
						<span class="block text-muted">{note.description}</span>
					</span>
				</li>
			{/each}
		</ul>
	</Row>

	<Row label="Facts">
		<dl class="grid gap-x-8 gap-y-5 sm:grid-cols-2">
			{#each facts as fact (fact.label)}
				<div class="border-t border-line pt-3">
					<dt class="label text-muted">{fact.label}</dt>
					<dd class="mt-1">{fact.value}</dd>
				</div>
			{/each}
		</dl>
	</Row>
</div>
