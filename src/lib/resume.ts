// The résumé, in the words of the one-page PDF (docs/resume-v11.tex, December 2026), so that the
// two never disagree. The home page shows the short form of the same entries: the years in place
// of the months, and one line in place of the bullets.
import { refinery, unsafeBlocks } from './refinery.js';
import { site } from './site.js';

export type Entry = {
	role: string;
	org: string;
	/** The months, as the résumé gives them. */
	when: string;
	/** A bullet may carry inline markup, which the résumé page renders as HTML. */
	bullets: string[];
	stack?: string;
	/** Where the code is. A project links its stack to it; a role has none. */
	url?: string;
};

/** An entry as the home page gives it. */
export type Role = Entry & {
	/** The same span, in years. */
	years: string;
	/** The entry in one line, in place of the bullets. */
	line: string;
};

export type Skill = {
	name: string;
	/** The whole list, as the résumé gives it; it may carry inline markup. */
	items: string;
	/** The same list, shorter, for the home page. */
	short: string;
};

/** The three facts that stand under the name, on the page, in the PDF and in the text file. */
export const clearance =
	'U.S. Citizen · Eligible for DoD Security Clearance · Open to Remote or Relocation';

export const summary =
	'I build AI systems that have to survive real work. Most recently that was PlanSmart, where I was the founding engineer and, for most of its life, the only one: a platform that reads hundreds of pages of building plans and tells a reviewer what to check. I write async Rust and Python, and I spend most of my time on what goes wrong: a model that won’t stop, a job that hangs, a page that costs a dollar.';

export const roles: Role[] = [
	{
		role: 'Founding Engineer',
		org: '2Build AI · PlanSmart',
		when: 'Oct. 2025 – Sep. 2026',
		years: '2025 – 2026',
		line: 'I built the whole thing: the analysis pipeline, billing, and the test gate.',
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
		years: '2025',
		line: 'OCR and validation pipelines that took a logistics client’s payment cycle from five days to same-day.',
		bullets: [
			'Built OCR extraction and rule-based validation pipelines, cutting a logistics client’s payment cycle from <strong>5 days to same-day</strong>.',
			'Instrumented multi-agent outputs with structured validation, retry logic, and an eval harness run on every prompt or model change.'
		]
	},
	{
		role: 'Full Stack Engineer, Financial Analytics',
		org: 'APX Financial Analytics',
		when: 'Jan. 2024 – Dec. 2024',
		years: '2024',
		line: 'An analytics platform for internal trading teams, and the options-volatility models behind it.',
		bullets: [
			'Built a full-stack analytics platform (Nuxt + Python) for internal trading teams on IBKR, ORATS, and CBOE market-data feeds; developed options-volatility forecasting models that improved out-of-sample Sharpe and CAGR in backtests.'
		]
	},
	{
		role: 'Quantitative Analyst',
		org: 'Independent Research',
		when: 'Feb. 2023 – Dec. 2023',
		years: '2023',
		line: 'Options-volatility forecasting. Finalist, Optiver Quantitative Finance Competition.',
		bullets: [
			'Options-volatility forecasting and market-microstructure research; built and backtested models on historical implied-volatility surfaces. <strong>Finalist, Optiver Quantitative Finance Competition</strong>.'
		]
	}
];

// The figures in the refinery entry are the ones in refinery.ts, so that they are counted once.
export const projects: Entry[] = [
	{
		role: 'refinery',
		org: 'open-source coding-agent harness in Rust',
		when: '2026',
		url: site.refinery,
		bullets: [
			`Built a local-first terminal coding agent on tokio and Ratatui: a streaming multi-turn loop with typed tool arguments, bounded turns, and rate-limit recovery that resumes from the last completed tool result; ${refinery.tools} workspace-sandboxed native tools; with no API key it runs a local model engine (about 50 tokens a second on a laptop CPU) and image model, and nothing leaves the machine.`,
			'Built the guardrails: a fail-closed approval gate where every tool, not only the shell, waits for the user’s answer; process-group kill and output caps, secret-path refusal, turn/token/USD budgets, and a verification gate on unverified edits.',
			`Built git-worktree-native swarms — dependency-aware DAGs dispatched in path-disjoint waves — and a verified merge queue that runs fmt/check/test, bisects failures, and fast-forwards only from a clean host. ${refinery.lines}k lines, ${refinery.tests.toLocaleString('en-US')} tests, ${unsafeBlocks(refinery.unsafe)}; ${refinery.start} to start, ${refinery.memory} peak memory, ${refinery.size} binary.`,
			'Added forty read-only specialist roles (OSINT, quant research, radar, sonar, CFO and more), each with its own tools and method; forty-five skills loaded on demand; and SQLite memory on sqlx, every query checked against the schema at compile time.'
		],
		stack: 'github.com/alex-egger/refinery'
	},
	{
		role: 'lembas',
		org: 'small, dense MCP servers in Rust',
		when: '2026',
		url: site.lembas,
		bullets: [
			'Built MCP servers that treat the answer as the product: typed args and answers with a published <code>outputSchema</code>, a byte ceiling that says what it left out, and read-only by construction. Nine tools over <code>/proc</code> and <code>/sys</code>; 62 tests across the workspace, MIT.'
		],
		stack: 'github.com/alex-egger/lembas-mcp'
	},
	{
		role: 'istari',
		org: 'local-first ReAct agents on llama.cpp',
		when: '2026',
		url: site.istari,
		bullets: [
			'Built a benchmark that measures what a machine can serve — which weights fit, which models really call tools, how throughput scales — and a ReAct agent on the configuration those measurements justify, reporting through a typed artifact a validator checks without trusting the model. 212 tests; local by default.'
		],
		stack: 'github.com/alex-egger/istari'
	}
];

/**
 * The coursework, as the one line the résumé gives it. It was a section until the two projects
 * took its room: it carries no degree, and the page has none to spare. The label is the résumé's
 * own word for it, so a parser looking for an education field still finds one.
 */
export const coursework =
	'Park University — Business & Finance, 2022–2025; DeepLearning.AI, Stanford Online and HarvardX ML.';

export const skills: Skill[] = [
	{
		name: 'Languages',
		items: 'Python, Rust, TypeScript/JavaScript, SQL (PostgreSQL, SQLite/sqlx)',
		short: 'Python, Rust, TypeScript/JavaScript, SQL'
	},
	{
		name: 'Agents & LLM',
		items:
			'agent loops on HTTPX + Pydantic and on tokio (rig, rmcp/MCP), bounded execution, tool routing, context pruning and compaction, persistent agent memory, mixture-of-experts graphs (LangGraph), eval and bake-off harnesses',
		short:
			'agent loops in Python and in Rust on tokio, bounded execution, tool routing, context pruning and compaction, eval and bake-off harnesses'
	},
	{
		name: 'Inference',
		items: 'vLLM, SGLang, llama.cpp (self-hosted and open-weight models)',
		short: 'vLLM, SGLang, llama.cpp; self-hosted and open-weight models'
	},
	{
		name: 'Backend & data',
		items:
			'FastAPI, Pydantic, PostgreSQL (job queues with <code>SKIP LOCKED</code>), Redis, ChromaDB; JWT/RBAC, multi-tenant scoping',
		short: 'FastAPI, Pydantic, PostgreSQL, Redis, ChromaDB; JWT/RBAC, multi-tenant scoping'
	},
	{
		name: 'Tooling',
		items:
			'Docker, Caddy, GitHub Actions, Linux, uv, ruff, Cargo, pytest, Playwright; SvelteKit, TypeScript',
		short: 'Docker, Caddy, GitHub Actions, Linux, Cargo, pytest, Playwright; SvelteKit, TypeScript'
	}
];
