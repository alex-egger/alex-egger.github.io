<script lang="ts">
	// The pipeline from the write-up's diagram, as a strip: seven steps, each with a few words on
	// what happens there. The write-up has the rest.
	const steps = [
		{ name: 'Upload', note: 'a plan set' },
		{ name: 'Context', note: 'per project' },
		{ name: 'PDF map-reduce', note: 'per page' },
		{ name: '49 analyses', note: 'tiered experts' },
		{ name: 'Synthesis', note: 'merge and QA' },
		{ name: 'Validators', note: 'nothing dropped' },
		{ name: 'Report', note: 'every finding on its page' }
	];
</script>

<ol class="pipeline mt-8" data-in>
	{#each steps as step, i (step.name)}
		<li style="--i: {i}">
			<p class="label">{step.name}</p>
			<p class="mt-1 text-sm text-(--muted)">{step.note}</p>
		</li>
	{/each}
</ol>
