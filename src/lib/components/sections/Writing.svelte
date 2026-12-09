<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import ItemList from '#lib/components/ui/ItemList.svelte';
	import { notes, formatDate } from '#lib/notes.js';
</script>

<Row label="Writing" index="05">
	<ItemList items={notes} key={(note) => note.slug}>
		{#snippet aside(note)}
			<time datetime={note.date}>{formatDate(note.date)}</time>
		{/snippet}
		{#snippet children(note)}
			<a class="link font-medium text-(--strong)" href="/notes/{note.slug}/">{note.title}</a>
			<span class="block text-(--muted)">{note.description}</span>
		{/snippet}
	</ItemList>
</Row>
