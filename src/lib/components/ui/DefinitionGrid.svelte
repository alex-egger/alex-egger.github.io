<script lang="ts">
	// A grid of small labelled facts, each on its own rule: the skills, and the facts at the foot of
	// the home page. Two columns where there is room for them, one where there is not.
	export type Definition = { label: string; value: string };

	let { items }: { items: Definition[] } = $props();
</script>

<dl class="grid gap-x-8 gap-y-5 sm:grid-cols-2" data-in-children>
	{#each items as item (item.label)}
		<div class="border-t border-(--rule) pt-3">
			<dt class="label text-(--muted)">{item.label}</dt>
			<dd class="mt-1">{item.value}</dd>
		</div>
	{/each}
</dl>
