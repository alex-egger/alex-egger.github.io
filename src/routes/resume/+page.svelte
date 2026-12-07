<script lang="ts">
	import Row from '#lib/components/Row.svelte';
	import { site } from '#lib/site.js';

	// The same wording as the one-page PDF (resume-v9.tex, December 2026), so the two never disagree.
	type Entry = { role: string; org: string; when: string; bullets: string[]; stack?: string };

	const summary =
		'Software engineer who ships production AI systems end to end — most recently as the founding engineer and sole builder of PlanSmart, a GovTech platform for AI plan review and code-compliance analysis over PDF plan sets. Strong async Rust and Python; designs for what production exposes: runaway outputs, hung jobs, cost per page.';

	const experience: Entry[] = [
		{
			role: 'Founding Engineer',
			org: '2Build AI · PlanSmart',
			when: 'Oct. 2025 – Sep. 2026',
			bullets: [
				'Built the analysis pipeline: a Postgres-backed job queue (<code>FOR UPDATE SKIP LOCKED</code>, leased tasks with heartbeats) driving a PDF map-reduce with tiled vision into a 49-expert analysis graph with tiered expert bands and cross-expert deduplication.',
				'Designed for the failure modes production exposed: capped vision output after 65k-token runaway responses, bounded structured-output retries that never retry on truncation, and wall-clock budgets whose consistency is checked at import.',
				'Built a model bake-off harness that replays the production extraction path and scores cost per page, first-try schema rate, and numeric recall, to evaluate cheaper vision models against the incumbent.',
				'Built billing and access control: Stripe subscriptions plus a prepaid credit wallet priced per page by tier, with webhook idempotency; JWT auth, org API keys, and a per-member permission catalog.',
				'Set the test gate — ruff, mypy, pyright, pytest with coverage floors on money paths, Playwright e2e — across ~105k lines of non-test Python, 59 tables, and ~4,300 API tests; hired and onboarded the second engineer.'
			],
			stack:
				'Python, FastAPI, LangGraph, PostgreSQL, ChromaDB, PyMuPDF, Stripe, SvelteKit, TypeScript, Docker, Caddy'
		},
		{
			role: 'AI Automation Engineer',
			org: 'Independent Consultant',
			when: 'Feb. 2025 – Sep. 2025',
			bullets: [
				"Built OCR extraction and rule-based validation pipelines, cutting a logistics client’s payment cycle from <strong>5 days to same-day</strong>.",
				'Instrumented multi-agent outputs with structured validation, retry logic, and an eval harness run on every prompt or model change.'
			]
		},
		{
			role: 'Full Stack Engineer, Financial Analytics',
			org: 'APX Financial Analytics',
			when: 'Jan. 2024 – Dec. 2024',
			bullets: [
				'Built a full-stack analytics platform (Nuxt + Python) for internal trading teams on IBKR, ORATS, and CBOE market-data feeds; developed options-volatility forecasting models that improved out-of-sample Sharpe and CAGR in backtests.'
			]
		},
		{
			role: 'Quantitative Analyst',
			org: 'Independent Research',
			when: 'Feb. 2023 – Dec. 2023',
			bullets: [
				'Options-volatility forecasting and market-microstructure research; built and backtested models on historical implied-volatility surfaces. <strong>Finalist, Optiver Quantitative Finance Competition</strong>.'
			]
		}
	];

	const projects: Entry[] = [
		{
			role: 'refinery',
			org: 'open-source coding-agent harness in Rust',
			when: '2026',
			bullets: [
				'Built a local-first terminal coding agent on tokio and Ratatui: a streaming multi-turn loop with typed tool arguments, bounded turns, and rate-limit recovery that resumes from the last completed tool result; 37 workspace-sandboxed native tools; with no API key it runs a local model engine (about 50 tokens a second on a laptop CPU) and image model, and nothing leaves the machine.',
				'Built the guardrails: a fail-closed approval gate where every tool, not only the shell, waits for the user’s answer; process-group kill and output caps, secret-path refusal, turn/token/USD budgets, and a verification gate on unverified edits.',
				'Built git-worktree-native swarms — dependency-aware DAGs dispatched in path-disjoint waves — and a verified merge queue that runs fmt/check/test, bisects failures, and fast-forwards only from a clean host. 96k lines, 807 tests, no unsafe; 6 ms start, 13 MB.',
				'Added eleven read-only specialist roles (data, OSINT, cyber, defense, hardware, legal, CFO), each with its own tools and method; skills loaded on demand; and SQLite memory on sqlx with compile-time-checked queries, recalling notes across sessions.'
			],
			stack: `github.com/alex-egger/refinery`
		}
	];

	const education = [
		{
			title: 'Park University',
			detail: 'Business & Finance coursework · 2022 – 2025',
			note: 'Left the MBA track to build AI systems full-time.'
		},
		{
			title: 'Online',
			detail:
				'DeepLearning.AI Deep Learning Specialization; Stanford Online Data Science & ML; HarvardX Machine Learning'
		}
	];

		const skills = [
		{
			name: 'Languages',
			items: 'Python, Rust, TypeScript/JavaScript, SQL (PostgreSQL, SQLite/sqlx)'
		},
		{
			name: 'Agents & LLM',
			items:
				'agent loops on HTTPX + Pydantic and on tokio (rig, rmcp/MCP), bounded execution, tool routing, context pruning and compaction, persistent agent memory, mixture-of-experts graphs (LangGraph), eval and bake-off harnesses'
		},
		{
			name: 'Inference',
			items: 'vLLM, SGLang, llama.cpp (self-hosted and open-weight models)'
		},
		{
			name: 'Backend & data',
			items:
				'FastAPI, Pydantic, PostgreSQL (job queues with <code>SKIP LOCKED</code>), Redis, ChromaDB; JWT/RBAC, multi-tenant scoping'
		},
		{
			name: 'Tooling',
			items: 'Docker, Caddy, GitHub Actions, Linux, uv, ruff, Cargo, pytest, Playwright; SvelteKit, TypeScript'
		}
	];

	const title = `Résumé · ${site.name}`;
	const description =
		'AI/agent engineer: founding engineer of PlanSmart, author of refinery. Rust, Python, agent systems.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
</svelte:head>

<header class="band grain">
	<div class="wrap py-12 sm:py-20" data-in-children>
		<p class="label text-muted-dark">Résumé</p>
		<h1 class="display-md mt-4">{site.name}</h1>
		<p class="mt-5">
			Kansas City Metro
			<span aria-hidden="true"> · </span>
			<a class="link" href="mailto:{site.email}">{site.email}</a>
			<span aria-hidden="true"> · </span>
			<a class="link" href={site.github}>github.com/alex-egger</a>
		</p>
		<p class="label mt-3 text-muted-dark">
			U.S. Citizen · Eligible for DoD Security Clearance · Open to Relocation
		</p>
		<p class="no-print label mt-8 flex flex-wrap gap-x-6 gap-y-2">
			<a class="link" href="/alexander-egger-resume.pdf" download>Download the PDF (December 2026) ↓</a>
			<a class="link" href="mailto:{site.email}">Email me</a>
		</p>
	</div>
</header>

<div class="wrap pb-16">
	<Row label="Summary">
		<p class="prose">{summary}</p>
	</Row>

	<Row label="Experience">
		{#each experience as entry (entry.when)}
			<article class="entry">
				<div class="entry-head">
					<h3 class="entry-title">{entry.role} <span class="org">· {entry.org}</span></h3>
					<span class="entry-when">{entry.when}</span>
				</div>
				<ul class="prose mt-2">
					{#each entry.bullets as bullet}
						<li>{@html bullet}</li>
					{/each}
				</ul>
				{#if entry.stack}
					<p class="entry-stack">{entry.stack}</p>
				{/if}
			</article>
		{/each}
	</Row>

	<Row label="Projects">
		{#each projects as entry (entry.role)}
			<article class="entry">
				<div class="entry-head">
					<h3 class="entry-title">{entry.role} <span class="org">· {entry.org}</span></h3>
					<span class="entry-when">{entry.when}</span>
				</div>
				<ul class="prose mt-2">
					{#each entry.bullets as bullet}
						<li>{@html bullet}</li>
					{/each}
				</ul>
				{#if entry.stack}
					<p class="entry-stack">
						<a class="link" href={site.refinery}>{entry.stack}</a>
					</p>
				{/if}
			</article>
		{/each}
	</Row>

	<Row label="Education">
		<ul class="prose">
			{#each education as item (item.title)}
				<li>
					<strong>{item.title}</strong>
					<span class="text-muted"> — {item.detail}</span>
					{#if item.note}
						<br />
						<span class="text-muted">{item.note}</span>
					{/if}
				</li>
			{/each}
		</ul>
	</Row>

	<Row label="Skills">
		<dl class="prose">
			{#each skills as skill (skill.name)}
				<div>
					<dt class="inline font-semibold">{skill.name}:</dt>
					<dd class="inline">{@html skill.items}</dd>
				</div>
			{/each}
		</dl>
	</Row>
</div>
