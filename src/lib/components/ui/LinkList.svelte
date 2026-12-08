<script lang="ts">
	// A row of small mono links, the way the TUI lists what it can do. `reveal` lets the row come
	// in with the rest of what is on screen when the page opens.
	export type Link = { label: string; href: string };

	let { links, reveal = false }: { links: Link[]; reveal?: boolean } = $props();
</script>

<ul class="label flex flex-wrap gap-x-7 gap-y-2" data-in={reveal ? true : undefined}>
	{#each links as link (link.href)}
		<li><a class="link" href={link.href}>{link.label}</a></li>
	{/each}
</ul>
