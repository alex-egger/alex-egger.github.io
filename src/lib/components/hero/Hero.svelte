<script lang="ts">
	import Demo from '#lib/components/terminal/Demo.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { demo } from '#lib/media.js';
	import { site } from '#lib/site.js';
	import HeroField from './HeroField.svelte';

	// Where the home page opens: the craft in one line, the proof in three sentences, the facts a
	// reader scans for, and then the terminal. The light behind it is in HeroField.
	const links = [
		{ label: 'refinery on GitHub ↗', href: site.refinery },
		{ label: 'Email', href: `mailto:${site.email}` },
		{ label: 'Résumé', href: '/resume/' }
	];

	/*
	 * The four things a reader scanning for a fit wants before the story: where, that no visa is
	 * needed, how long, and in what. They used to sit at the foot of the page, below the work. The
	 * clearance line waits down there for the reader it is meant for: up here it told everyone
	 * else that this is a defense candidate.
	 */
	const facts = [
		site.location,
		site.citizenship,
		`In software since ${site.since}`,
		'Rust and Python'
	];
</script>

<section class="hero grain">
	<HeroField />

	<div class="wrap pt-8 sm:pt-12">
		<!--
			A column that can be re-ordered. On a phone everything a reader can act on comes first:
			the "open to" line under the headline, then the links and the facts, and only then the
			paragraph. With the paragraph where it is written, the links had fallen just below the
			first screen. From the small breakpoint up everything stands in the order it is written
			here, which is also the order it is read out in.
		-->
		<div class="flex flex-col">
			<div class="order-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2" data-in>
				<p class="tag">AI / agent engineer</p>
				<!--
					Where the plate's fix stands, for a reader who wants it. On a phone it cost a line of
					the first screen and said nothing that line was for.
				-->
				<p class="tag tabular-nums hidden sm:block">39.10° N · 94.58° W</p>
			</div>
			<!--
				Heavier than the page titles it shares a class with. This is the one line on the site
				that has to stand on its own, and at the titles' weight it read as a heading rather than
				as a claim. It is two sentences, and balance keeps one to a line wherever two lines fit.
			-->
			<h1 class="display-md order-2 mt-6 font-semibold" data-decode>
				I build agent harnesses. The model is the easy part.
			</h1>
			<!--
				Set to 44rem rather than the 48 the measure allows: the plate's centre mark stands
				level with this paragraph, and at the narrower measure its longest line stops short of
				the mark from 1280 wide, where the 48 ran into it until about 1360.
			-->
			<p
				class="order-6 mt-7 max-w-[44rem] text-lg leading-relaxed text-muted-dark sm:order-3 sm:text-xl"
				data-in
			>
				I’m a software engineer in Kansas City. A harness is the code around a model: which tools it
				can call, what it has to ask before doing, how much it’s allowed to spend, and how you know
				the job actually got done. I was the founding engineer at
				<a class="link" href="/plansmart/">PlanSmart</a>, which read building plans and sent back a
				compliance report. Now I write <a class="link" href={site.refinery}>refinery</a>, an
				open-source coding agent in Rust that runs in your terminal. Most of the work is in what
				happens when things go wrong: a model that won’t stop, a job that hangs, a page that costs a
				dollar to read.
			</p>
			<div class="order-4 mt-8">
				<LinkList {links} reveal />
			</div>
			<p class="order-3 mt-6 flex items-center gap-2.5 text-base text-paper sm:order-5" data-in>
				<span class="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
				Open to AI engineering roles and contract work. Remote, on-site, or relocated. Flexible on the
				rest.
			</p>
			<ul
				class="facts order-5 mt-4 flex flex-wrap gap-x-3 gap-y-1 sm:order-6"
				aria-label="At a glance"
				data-in
			>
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
	</div>

	<Demo
		wide
		class="mt-8 sm:mt-10"
		sources={demo}
		poster="/media/refinery-demo-poster.webp"
		alt="refinery in a terminal: it opens on a full-screen factory scene that fades as the prompt is typed; a prompt typed with an @ mention, the agent's first read waiting for an answer, then a table that maps the crate; a fan-out starts three research subagents, one per layer of the crate, each in its own git worktree; and a shell command asks before it runs and prints three commits."
	/>
</section>
