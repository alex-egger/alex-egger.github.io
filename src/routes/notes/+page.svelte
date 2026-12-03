<script lang="ts">
	import Writeup, { metadata as plansmart } from '../../content/plansmart.md';
	import { notes, formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';

	const title = `Notes · ${site.name}`;
	const description =
		'Short pieces on building agent systems: what failed, what it taught me, and what I would do differently.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
</svelte:head>

<header class="band grain">
	<div class="wrap py-12 sm:py-20" data-in-children>
		<p class="label text-muted-dark">Writing</p>
		<h1 class="display-md mt-4">Notes</h1>
		<p class="mt-5 max-w-2xl text-lg leading-relaxed text-muted-dark">{description}</p>
	</div>
</header>

<article class="wrap pb-16">
	<div class="pt-6">
		<ul class="item-list" data-in-children>
			{#each notes as note (note.slug)}
				<li class="item">
					<span class="label pt-0.5 text-muted">
						<time datetime={note.date}>{formatDate(note.date)}</time>
					</span>
					<span>
						<a class="link font-medium text-ink" href="/notes/{note.slug}/">{note.title}</a>
						<span class="block text-muted">{note.description}</span>
					</span>
				</li>
			{/each}
		</ul>
	</div>

	<h2 class="label mt-6 text-muted">Longer</h2>
	<ul class="item-list mt-3" data-in-children>
		<li class="item">
			<span class="label pt-0.5 text-muted">
				<time datetime={plansmart.date}>{formatDate(plansmart.date)}</time>
			</span>
			<span>
				<a class="link font-medium text-ink" href="/plansmart/">{plansmart.title}</a>
				<span class="block text-muted">{plansmart.description}</span>
			</span>
		</li>
	</ul>

	<p class="label mt-10"><a class="link" href="/">← Home</a></p>
</article>
