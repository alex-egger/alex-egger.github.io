<script lang="ts">
	import Row from '#lib/components/Row.svelte';
	import { education, projects, roles as experience, skills, summary } from '#lib/resume.js';
	import { site } from '#lib/site.js';

	// The entries, the education and the skills are in src/lib/resume.ts, in the words of the
	// one-page PDF (resume-v9.tex, December 2026), so the two never disagree.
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
		<p class="tag">Résumé</p>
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
