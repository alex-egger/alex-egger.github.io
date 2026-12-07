<script lang="ts">
	import Row from '#lib/components/Row.svelte';
	import Terminal from '#lib/components/Terminal.svelte';
	import Work from '#lib/components/Work.svelte';
	import { notes, formatDate } from '#lib/notes.js';
	import { refinery } from '#lib/refinery.js';
	import { sessions } from '#lib/sessions.js';
	import { site } from '#lib/site.js';

	// Counted in the repository as it stands; the figures live with the rest of what the page says
	// about refinery.
	const specs = [
		{ value: refinery.tools, suffix: '', label: 'native tools' },
		{ value: refinery.unsafe, suffix: '', label: 'unsafe blocks' },
		{ value: refinery.tests, suffix: '', label: 'tests passing' },
		{ value: refinery.lines, suffix: 'k', label: 'lines of Rust' }
	];

	// The résumé's facts, in its words, so the two never disagree. This is the short version;
	// /resume/ has the bullets and the months.
	const roles = [
		{
			when: '2025 – 2026',
			role: 'Founding Engineer',
			org: '2Build AI · PlanSmart',
			line: 'A plan-review platform, built end to end: the analysis pipeline, billing and access control, and the test gate.'
		},
		{
			when: '2025',
			role: 'AI Automation Engineer',
			org: 'Independent Consultant',
			line: 'OCR and validation pipelines that took a logistics client’s payment cycle from five days to same-day.'
		},
		{
			when: '2024',
			role: 'Full Stack Engineer, Financial Analytics',
			org: 'APX Financial Analytics',
			line: 'An analytics platform for internal trading teams, and the options-volatility models behind it.'
		},
		{
			when: '2023',
			role: 'Quantitative Analyst',
			org: 'Independent Research',
			line: 'Options-volatility forecasting. Finalist, Optiver Quantitative Finance Competition.'
		}
	];

	const skills = [
		{
			name: 'Languages',
			items: 'Python, Rust, TypeScript/JavaScript, SQL'
		},
		{
			name: 'Agents & LLM',
			items:
				'agent loops in Python and in Rust on tokio, bounded execution, tool routing, context pruning and compaction, eval and bake-off harnesses'
		},
		{
			name: 'Inference',
			items: 'vLLM, SGLang, llama.cpp; self-hosted and open-weight models'
		},
		{
			name: 'Backend & data',
			items: 'FastAPI, Pydantic, PostgreSQL, Redis, ChromaDB; JWT/RBAC, multi-tenant scoping'
		},
		{
			name: 'Tooling',
			items: 'Docker, Caddy, GitHub Actions, Linux, Cargo, pytest, Playwright; SvelteKit, TypeScript'
		}
	];

	const facts = [
		{ label: 'Location', value: site.location },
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
			I’m a software engineer in Kansas City who ships AI systems end to end. I was the founding
			engineer of PlanSmart, a plan-review platform, and I write
			<a class="link" href={site.refinery}>refinery</a>, an open-source coding agent in Rust. I design
			for what production exposes: runaway outputs, hung jobs, cost per page.
		</p>
		<ul class="label mt-8 flex flex-wrap gap-x-7 gap-y-2" data-in>
			<li><a class="link" href={site.refinery}>refinery on GitHub ↗</a></li>
			<li><a class="link" href="mailto:{site.email}">Email</a></li>
			<li><a class="link" href="/resume/">Résumé</a></li>
		</ul>
	</div>

	<Terminal
		wide
		class="mt-10 sm:mt-12"
		{sessions}
		caption="refinery, replayed · the y is yours"
		note="real sessions, byte for byte"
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
	<Row label="Experience" index="01">
		<ul class="item-list" data-in-children>
			{#each roles as role (role.when)}
				<li class="item">
					<span class="label pt-0.5 text-(--muted)">{role.when}</span>
					<span>
						<span class="font-medium text-(--strong)">{role.role}</span>
						<span class="text-(--muted)"> · {role.org}</span>
						<span class="block text-(--muted)">{role.line}</span>
					</span>
				</li>
			{/each}
		</ul>
		<p class="mt-5">
			<a class="link" href="/resume/">The full résumé →</a>
		</p>
	</Row>

	<Row label="Selected work" index="02" roomy>
		<Work />
	</Row>

	<Row label="Skills" index="03">
		<dl class="grid gap-x-8 gap-y-5 sm:grid-cols-2" data-in-children>
			{#each skills as skill (skill.name)}
				<div class="border-t border-(--rule) pt-3">
					<dt class="label text-(--muted)">{skill.name}</dt>
					<dd class="mt-1">{skill.items}</dd>
				</div>
			{/each}
		</dl>
	</Row>

	<Row label="Writing" index="04">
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

	<Row label="Facts" index="05">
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

	<!-- Which section is on the page, and how far down. The readout in src/lib/motion keeps it true. -->
<aside class="readout" data-readout="00 · Top" aria-hidden="true">
	<p class="label">00 · Top</p>
	<p class="label text-accent">000%</p>
</aside>
