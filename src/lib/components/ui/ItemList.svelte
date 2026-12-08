<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	// A list of rows with something on the left and the words on the right: the years beside a
	// role, a date beside a note. Both halves are snippets, so a row holds whatever its page needs
	// while the shape of the list stays in one place.
	let {
		items,
		key,
		aside,
		children
	}: {
		items: T[];
		key: (item: T) => string;
		aside: Snippet<[T]>;
		children: Snippet<[T]>;
	} = $props();
</script>

<ul class="item-list" data-in-children>
	{#each items as item (key(item))}
		<li class="item">
			<span class="label pt-0.5 text-(--muted)">{@render aside(item)}</span>
			<span>{@render children(item)}</span>
		</li>
	{/each}
</ul>
