<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import {
		clearance,
		coursework,
		projects,
		roles as experience,
		skills,
		summary
	} from '#lib/resume.js';
	import { site } from '#lib/site.js';
	import { profile } from '#lib/structured.js';

	// The entries, the coursework and the skills are in src/lib/resume.ts, in the words of the
	// one-page PDF (docs/resume-v11.tex, December 2026), so the two never disagree.
	const title = `Résumé · ${site.name}`;
	const description =
		'The résumé of Alexander Egger: PlanSmart, refinery, and the work behind them.';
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
