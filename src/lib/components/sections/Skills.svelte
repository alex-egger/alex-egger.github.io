<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import DefinitionGrid from '#lib/components/ui/DefinitionGrid.svelte';
	import { skills } from '#lib/resume.js';

	// The home page shows the short form of each list; the résumé has the whole of it.
	const items = skills.map((skill) => ({ label: skill.name, value: skill.short }));
</script>

<Row label="Skills" index="06">
	<DefinitionGrid {items} />
</Row>
