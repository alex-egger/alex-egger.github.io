<script lang="ts">
	import Demo from '#lib/components/terminal/Demo.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { site } from '#lib/site.js';
	import HeroField from './HeroField.svelte';

	// Where the home page opens: what I do, in one sentence the headline sets up, and then the
	// terminal, which is the proof. The light behind it is in HeroField.
	const links = [
		{ label: 'refinery on GitHub ↗', href: site.refinery },
		{ label: 'Email', href: `mailto:${site.email}` },
		{ label: 'Résumé', href: '/resume/' }
	];

	/*
	 * The four things a reader scanning for a fit wants before the story: where, what may be
	 * cleared, how long, and in what. They used to sit at the foot of the page, below the work.
	 */
	const facts = [
		site.location,
		site.clearance,
		`In software since ${site.since}`,
		'Rust and Python'
	];
</script>

<section class="hero grain">
	<HeroField />

	<div class="wrap pt-8 sm:pt-12">
		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2" data-in>
			<p class="tag">AI / agent engineer</p>
			<p class="tag tabular-nums">39.10° N · 94.58° W</p>
		</div>
		<h1 class="display-md mt-6" data-decode>AI systems that have to survive real&nbsp;work.</h1>
		<p class="mt-7 max-w-3xl text-lg leading-relaxed text-muted-dark sm:text-xl" data-in>
			I’m a software engineer in Kansas City. For most of its life I was the only engineer at
			PlanSmart, which took in building plans and sent back a compliance report. I built the
			validation and permitting rules, the CAD work, and the workflow automation that sat in
			between. Now I write <a class="link" href={site.refinery}>refinery</a>, a coding agent that
			runs in your terminal on your own machine. Most of the work is in what happens when things go
			wrong: a model that won’t stop, a job that hangs, a page that costs a dollar.
		</p>
		<div class="mt-8">
			<LinkList {links} reveal />
		</div>
		<p class="mt-6 flex items-center gap-2.5 text-base text-paper" data-in>
			<span class="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
			Open to AI engineering roles — remote, on-site, or relocated. Flexible on the rest.
		</p>
		<ul class="facts mt-4 flex flex-wrap gap-x-3 gap-y-1" aria-label="At a glance" data-in>
			{#each facts as fact, at (fact)}
				<li class="flex items-center">
					<!--
						The dots part facts that share a line. On a phone few of them do, and a dot that
						began a line on its own read as a stray mark, so there the space does it alone.
					-->
					{#if at > 0}<span class="mr-3 hidden select-none sm:inline" aria-hidden="true">
							·
						</span>{/if}
					{fact}
				</li>
			{/each}
		</ul>
	</div>

	<Demo
		wide
		class="mt-8 sm:mt-10"
		src="/media/refinery-demo.mp4"
		poster="/media/refinery-demo-poster.webp"
		alt="refinery in a terminal: it opens on a full-screen factory scene that fades as the prompt is typed; a prompt typed with an @ mention, the agent's first read waiting for an answer, then a table that maps the crate; a fan-out starts three research subagents, one per layer of the crate, each in its own git worktree; and a shell command asks before it runs and prints three commits."
	/>
</section>
