<script lang="ts">
	import { metadata as plansmart } from '../../content/plansmart.md';
	import ItemList from '#lib/components/ui/ItemList.svelte';
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { notes, formatDate } from '#lib/notes.js';
	import { site } from '#lib/site.js';

	const title = `Notes · ${site.name}`;
	const description =
		'Short pieces on building agent systems: what failed, what it taught me, and what I would do differently.';
	// The one longer piece, which has an address of its own rather than living under /notes/.
	const longer = [{ ...plansmart, href: '/plansmart/' }];
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
</svelte:head>

<PageBand label="Writing" title="Notes">
	<p class="mt-5 max-w-2xl text-lg leading-relaxed text-muted-dark">{description}</p>
</PageBand>

<article class="wrap pb-16">
	<div class="pt-6">
		<ItemList items={notes} key={(note) => note.slug}>
			{#snippet aside(note)}
				<time datetime={note.date}>{formatDate(note.date)}</time>
			{/snippet}
			{#snippet children(note)}
				<a class="link font-medium text-paper" href="/notes/{note.slug}/">{note.title}</a>
				<span class="block text-muted">{note.description}</span>
			{/snippet}
		</ItemList>
	</div>

	<h2 class="tag mt-6">Longer</h2>
	<div class="mt-3">
		<ItemList items={longer} key={(piece) => piece.href}>
			{#snippet aside(piece)}
				<time datetime={piece.date}>{formatDate(piece.date)}</time>
			{/snippet}
			{#snippet children(piece)}
				<a class="link font-medium text-paper" href={piece.href}>{piece.title}</a>
				<span class="block text-muted">{piece.description}</span>
			{/snippet}
		</ItemList>
	</div>

	<p class="label mt-10"><a class="link" href="/">← Home</a></p>
</article>
