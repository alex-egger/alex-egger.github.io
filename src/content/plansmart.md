<script module>
	export const metadata = {
		title: 'How PlanSmart worked',
		description:
			"What it took to build an AI plan-review platform as its only engineer: what it was for, why it was hard, what went wrong, and what I'd do differently. No code, no prompts, no customer details.",
		date: '2026-12-02'
	};
</script>

*PlanSmart was a GovTech platform for reviewing building plans with AI. I was the founding
engineer, and for most of its life the only one. The code belongs to the company, so this is the
story without it: no code, no prompts, no customer details.*

## What it was for

A commercial construction project starts with a plan set: hundreds of pages of drawings and
specifications. Someone has to check all of it against the building code before a permit is
issued. That is hours to days of skilled attention, and it doesn't happen once. Plans get
revised, and the whole set gets checked again.

PlanSmart let a reviewer drop a plan set on a page and get back a compliance report. Every
finding pointed at the page it came from, so checking one is a matter of turning to that page,
not hunting through the drawings. A report with page numbers is something a reviewer can argue
with, which is the point: it is easy to trust a finding you can check, and easy to dismiss one you
can't.

It was built to assist, not to replace. The first read, the part where you turn every page and
hope you didn't miss anything, is the part nobody is good at for eight hours a day. That is the
part the machine did. The reviewer made every call after that.

## Why it was hard

A plan set is not a document. It is a stack of drawings where the line you need is a dimension
in a detail bubble a quarter of an inch tall, on a page somebody scanned sideways. So each page
is rendered at up to four times zoom, cut into overlapping tiles, and read tile by tile by a
vision model. That is the expensive step, and nothing gets read twice: what the model saw on a
page is stored, keyed by the page's content, and every later pass reuses it.

One read is not a review either. The analysis was split into forty-nine narrow jobs, things like
egress, occupancy and structural notes, each doing exactly one thing. How many run depends on the
tier: fifteen for a fast pass, all forty-nine for a full review.

Then there is the model. It goes wrong in two consistent ways: it reports things that are not on
the page, and it quietly loses things that are. So nothing went into a report on a model's word.
Forty-nine passes over one page produce a pile of overlapping findings. They get merged and
cleaned up by text similarity, with extra cross-checks at the higher tiers, and what is left goes
to validators. They re-do the arithmetic on every sum, cross-check a separate pass that reads the
stamps, and pin each finding to a real page number from a closed list. A validator can mark a
finding wrong. It cannot quietly delete one.

That last rule came from an incident, and it was the right call. The system flags, a human
decides.

```
upload ─► context ─► PDF map-reduce ─► 49 expert analyses ─► synthesis ─► validators ─► report
          (per project)  (per page:       (tiered bands:       (merge +     (annotate,     (page
                          tiled vision,    15 / 44 / 47 / 49)   QA passes)   never drop)     references)
                          cached)
```

## What going live taught me

None of this came from reading. Each one came from something going wrong.

Some model responses ran to 65,536 tokens, about a dollar a page. Vision output has a cap now,
retries on structured output are bounded and never retry on truncation, and the chat agent got a
recursion limit.

A context build once hung for 21 hours. The wall-clock budgets are named constants now, and they
are checked at import time, so a set of budgets that cannot work fails to start instead of
hanging.

"Cheaper" is a measurement, not a feeling. I built a harness that replays the production
extraction path over sample pages and scores cost per page, first-try schema rate and numeric
recall. Swapping models became something you measure first.

Reading a page is the expensive step, so it should happen once. Signed, content-keyed extractions
turned a re-run from "read every page again" into "use what you already paid for."

And if the pipeline failed, the customer was never charged for it. Our bugs came out of our
margin.

## What I'd do differently

If I built it again, the rulebook would come first. Compliance analysis leaned on the model's own
knowledge of the code, plus a small set of hand-written overlays for each jurisdiction. It should
have been a versioned, citable library of requirements per jurisdiction. The requirements are the
part that has to be right, and the model should be reading them, not recalling them.

Tenancy belonged in the database. Isolation lived in application code, in hundreds of places that
each had to remember the organization filter. One forgotten filter is a cross-tenant leak.
Row-level security would have removed that whole category of mistake, and I would push for it
early next time.

We never had ground truth for accuracy. The proxy was agreement with the model we started with,
which tells you what changed, not what is correct. That is worth something. It is not the same as
knowing.

And there were too many knobs. Hundreds of configuration flags meant the system's real behavior
depended on an environment file nobody could hold in their head.

## By the numbers

For most of its life I was the only engineer. About 105k lines of non-test Python, 59 tables,
116 migrations, a 112-route SvelteKit front end and around 4,300 API tests, behind a gate of ruff,
mypy, pyright, pytest with coverage floors on the money paths, and Playwright end to end. I hired
and onboarded the second engineer.

The unglamorous parts were real too, and none of them were optional: a job queue in Postgres with
a lease and a heartbeat, organizations and per-member permissions, Stripe subscriptions with a
prepaid wallet charged per page, and deploys that kept the previous image around so a bad one
could be rolled back.

Stack: FastAPI, LangGraph, Postgres, ChromaDB, PyMuPDF, SvelteKit, Stripe, Docker, Caddy.
