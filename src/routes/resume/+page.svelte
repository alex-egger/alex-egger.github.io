<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import PreviewImage from '#lib/components/ui/PreviewImage.svelte';
	import {
		clearance,
		coursework,
		projects,
		roles as experience,
		skills,
		summary
	} from '#lib/resume.js';
	import { previews, site } from '#lib/site.js';
	import { profile } from '#lib/structured.js';

	// The entries, the coursework and the skills are in src/lib/resume.ts, in the words of the
	// one-page PDF (docs/resume-v11.tex, December 2026), so the two never disagree.
	const title = `Résumé · ${site.name}`;
	const description =
		'The résumé of Alexander Egger: PlanSmart, refinery, and the work behind them.';

	/*
	 * The write-up behind an entry, where there is one, found by the entry's organisation or its
	 * name. It is a way round the site and not a line of the résumé, so it stays off paper, where
	 * the page has to match the PDF.
	 */
	const writeups: Record<string, { href: string; label: string }> = {
		'2Build AI · PlanSmart': { href: '/plansmart/', label: 'How PlanSmart worked →' },
		refinery: { href: '/refinery/', label: 'How refinery works →' }
	};
	const writeupFor = (entry: { org: string; role: string }) =>
		writeups[entry.org] ?? writeups[entry.role];
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<link rel="alternate" type="text/plain" href="/resume.txt" title="Résumé, plain text" />
	<!-- Svelte leaves a non-JavaScript script tag as raw text, so the tag has to go out whole. -->
	{@html `<script type="application/ld+json">${JSON.stringify(profile)}</script>`}
</svelte:head>

<!-- Outside the head: a component carries its own head tags up, and cannot stand inside the head. -->
<PreviewImage {...previews.resume} />

<PageBand label="Résumé" title={site.name}>
	<p class="mt-5">
		Kansas City Metro
		<span aria-hidden="true"> · </span>
		<a class="link" href="mailto:{site.email}">{site.email}</a>
		<span aria-hidden="true"> · </span>
		<a class="link" href={site.github}>github.com/alex-egger</a>
	</p>
	<p class="label mt-3 text-muted-dark">{clearance}</p>
	<p class="no-print label mt-8 flex flex-wrap gap-x-6 gap-y-2">
		<a class="link" href="/alexander-egger-resume.pdf" download>
			Download the PDF (December 2026) ↓
		</a>
		<a class="link" href="mailto:{site.email}">Email me</a>
	</p>
</PageBand>

<div class="wrap pb-16">
	<Row label="Summary">
		<p class="prose">{summary}</p>
	</Row>

	<Row label="Experience">
		{#each experience as entry (entry.when)}
			{@const writeup = writeupFor(entry)}
			<article class="entry">
				<div class="entry-head">
					<h3 class="entry-title">{entry.role} <span class="org">· {entry.org}</span></h3>
					<span class="entry-when">{entry.when}</span>
				</div>
				<ul class="prose mt-2">
					{#each entry.bullets as bullet (bullet)}
						<li>{@html bullet}</li>
					{/each}
				</ul>
				{#if entry.stack}
					<p class="entry-stack">{entry.stack}</p>
				{/if}
				{#if writeup}
					<p class="no-print mt-2"><a class="link" href={writeup.href}>{writeup.label}</a></p>
				{/if}
			</article>
		{/each}
	</Row>

	<Row label="Projects">
		{#each projects as entry (entry.role)}
			{@const writeup = writeupFor(entry)}
			<article class="entry">
				<div class="entry-head">
					<h3 class="entry-title">{entry.role} <span class="org">· {entry.org}</span></h3>
					<span class="entry-when">{entry.when}</span>
				</div>
				<ul class="prose mt-2">
					{#each entry.bullets as bullet (bullet)}
						<li>{@html bullet}</li>
					{/each}
				</ul>
				{#if entry.stack}
					<p class="entry-stack">
						{#if entry.url}
							<a class="link" href={entry.url}>{entry.stack}</a>
						{:else}
							{entry.stack}
						{/if}
					</p>
				{/if}
				{#if writeup}
					<p class="no-print mt-2"><a class="link" href={writeup.href}>{writeup.label}</a></p>
				{/if}
			</article>
		{/each}
	</Row>

	<Row label="Coursework">
		<p class="prose">{coursework}</p>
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
