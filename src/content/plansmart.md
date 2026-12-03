<script module>
	export const metadata = {
		title: 'How PlanSmart worked',
		description:
			'The architecture of an AI plan-review platform, and what running it taught me. No code, no prompts, no customer details.',
		date: '2026-12-02'
	};
</script>

*PlanSmart was a GovTech platform for AI-assisted building plan review. I was the founding
engineer and, for most of its life, the only engineer. The code belongs to the company. This
is a description of the architecture and of what running it taught me — no code, no prompts,
no customer details.*

## The problem

A commercial construction project submits a plan set: often hundreds of pages of drawings
and specifications. A reviewer checks it against the building code. That takes hours to days
of skilled attention, and it happens again for every revision.

PlanSmart let someone drag in a plan set and get back a structured compliance report, with
every finding tied to the page it came from.

## The shape of it

```
upload ─► context ─► PDF map-reduce ─► 49 expert analyses ─► synthesis ─► validators ─► report
          (per project)  (per page:       (tiered bands:       (merge +     (annotate,     (page
                          tiled vision,    15 / 44 / 47 / 49)   QA passes)   never drop)     references)
                          cached)
```

- **Map-reduce over pages.** Each page is rendered at up to 4× zoom and tiled, up to 5×5 with
  overlap, when it is large. A vision model reads each tile into a typed per-page extraction.
  Reading a page is the expensive step, so extractions are cached per project and keyed by
  content: re-running an analysis never re-reads a PDF.
- **Experts.** Forty-nine narrow analyses — egress, occupancy, structural notes, and so on —
  each a prompt with one job, run in parallel under a concurrency limit. Tiers decide how many
  run: 15 for a fast pass, all 49 for a full review.
- **Synthesis.** Findings are merged and de-duplicated by text similarity, with extra
  cross-validation passes at the higher tiers.
- **Validators that annotate but never drop.** They check arithmetic on written sums,
  cross-check a separate stamp-reading pass, and resolve every finding to a real page number
  drawn from a closed list. They can flag and correct a reference, but they cannot silently
  delete a finding. That rule came from an incident, and it was right: the system flags, a
  human decides.

## The parts that made it real

- **A job queue in Postgres.** `FOR UPDATE SKIP LOCKED`, a lease, a heartbeat, a poll. No
  broker to operate; Redis was optional and only for rate limits.
- **Tenancy and billing as first-class.** Organizations, roles, a per-member permission
  catalog. Stripe subscriptions plus a prepaid credit wallet charged per page by tier, with an
  estimate-then-charge lockstep and idempotent webhooks.
- **Retrieval kept simple.** Tenant-uploaded constraint documents in one vector collection per
  organization.
- **A test gate with teeth.** ruff, mypy, pyright, pytest with coverage floors (higher on the
  money paths), svelte-check, vitest, and Playwright end to end — about 4,300 API tests across
  roughly 105k lines of non-test Python, 59 tables, 116 migrations, and a 112-route SvelteKit
  front end.
- **Boring deploys.** Docker Compose behind Caddy on one host, and a deploy script that backs
  up, runs migrations, checks parity, cuts over, and keeps the previous image for rollback.

**Stack:** FastAPI, LangGraph, Postgres, ChromaDB, PyMuPDF, SvelteKit, Stripe, Docker, Caddy.

## What production taught me

Each of these came from something that actually went wrong.

- **Outputs need caps.** Some model responses ran to 65,536 tokens at about a dollar a page.
  Vision output got a token cap, structured-output retries were bounded and never retried on
  truncation, and the chat agent got a recursion limit.
- **Write the timeouts down and check them.** A context build once hung for 21 hours. The
  wall-clock budgets became named constants, and their consistency is checked at import time:
  an impossible set of budgets fails to start.
- **"Cheaper" is a measurement.** I built a bake-off harness that replays the production
  extraction path over sample pages and scores cost per page, first-try schema rate, numeric
  recall, and tag overlap. Swapping models became a measured decision.
- **Cache the expensive thing.** Signed, content-keyed extractions turned a re-run from
  "re-read every page" into "reuse what you already paid for."
- **Don't bill for your own failures.** Deterministic failures were never charged to the
  customer.

## What I'd do differently

- **The rulebook should be data.** Compliance analysis leaned on the model's own knowledge of
  the code plus a small set of hand-written jurisdiction overlays. The first thing I would
  build properly is the code library itself, as versioned, citable data per jurisdiction.
- **Tenancy belonged in the database.** Isolation was enforced in application code, in
  hundreds of places that each had to remember the organization filter. One forgotten filter is
  a cross-tenant leak. I would push that into row-level security.
- **Quality needed ground truth.** Our accuracy proxy was agreement with the incumbent model,
  which measures change rather than correctness.
- **Fewer knobs.** Hundreds of configuration flags meant real behaviour depended on an
  environment file nobody could hold in their head.
