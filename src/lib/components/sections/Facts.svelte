<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import DefinitionGrid from '#lib/components/ui/DefinitionGrid.svelte';
	import { site } from '#lib/site.js';

	const items = [
		{ label: 'Location', value: site.location },
		{ label: 'Focus', value: 'Agent systems: harness, tools and limits' },
		{ label: 'Clearance', value: 'U.S. citizen, eligible for a DoD security clearance' },
		{ label: 'Open to', value: 'AI engineering roles — remote, on-site, or relocated' }
	];
</script>

<Row label="Facts" index="07">
	<DefinitionGrid {items} />
</Row>
