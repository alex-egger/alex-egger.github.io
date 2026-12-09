<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import ItemList from '#lib/components/ui/ItemList.svelte';
	import { roles } from '#lib/resume.js';

	// The résumé's entries in its words, so the two never disagree: this is the short form, and
	// /resume/ has the bullets and the months. Both come from src/lib/resume.ts.
</script>

<Row label="Experience" index="02">
	<ItemList items={roles} key={(role) => role.when}>
		{#snippet aside(role)}{role.years}{/snippet}
		{#snippet children(role)}
			<span class="font-medium text-(--strong)">{role.role}</span>
			<span class="text-(--muted)"> · {role.org}</span>
			<span class="block text-(--muted)">{role.line}</span>
		{/snippet}
	</ItemList>
	<p class="mt-5">
		<a class="link" href="/resume/">The full résumé →</a>
	</p>
</Row>
