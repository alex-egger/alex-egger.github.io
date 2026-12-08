<script lang="ts">
	import Row from '#lib/components/Row.svelte';
	import Terminal from '#lib/components/Terminal.svelte';
	import Work from '#lib/components/Work.svelte';
	import { notes, formatDate } from '#lib/notes.js';
	import { refinery } from '#lib/refinery.js';
	import { roles, skills } from '#lib/resume.js';
	import { sessions } from '#lib/sessions.js';
	import { site } from '#lib/site.js';

	// Counted in the repository as it stands; the figures live with the rest of what the page says
	// about refinery.
	type Spec = { value: number; suffix: string; label: string };

	const specs: Spec[] = [
		{ value: refinery.tools, suffix: '', label: 'native tools' },
		{ value: refinery.unsafe, suffix: '', label: 'unsafe blocks' },
		{ value: refinery.tests, suffix: '', label: 'tests passing' },
		{ value: refinery.lines, suffix: 'k', label: 'lines of Rust' }
	];

	// The résumé's entries and skills, in its words, so the two never disagree: this is the short
	// form, and /resume/ has the bullets and the months. Both come from src/lib/resume.ts.
	type Fact = { label: string; value: string };

	const facts: Fact[] = [
		{ label: 'Location', value: site.location },
		{ label: 'Focus', value: 'Agent systems: bounded execution, tool routing, evals' },
		{ label: 'Clearance', value: 'U.S. citizen, eligible for a DoD security clearance' },
		{ label: 'Open to', value: 'AI engineering roles; relocation' }
	];
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<meta name="theme-color" content="#050506" />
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
		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2" data-in>
			<p class="tag">AI / agent engineer</p>
			<p class="tag tabular-nums">39.10° N · 94.58° W</p>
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
					<span class="label pt-0.5 text-(--muted)">{role.years}</span>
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
					<dd class="mt-1">{skill.short}</dd>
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
