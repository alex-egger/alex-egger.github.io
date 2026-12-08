<script lang="ts">
	import { stages } from '#lib/pipeline.js';

	// The pipeline from the write-up's diagram, as a strip: seven steps, each with a few words on
	// what happens there. The write-up has the rest.
</script>

<ol class="pipeline mt-8" data-in>
	{#each stages as stage, i (stage.brief.name)}
		<li style="--i: {i}">
			<p class="label">{stage.brief.name}</p>
			<p class="mt-1 text-sm text-(--muted)">{stage.brief.note}</p>
		</li>
	{/each}
</ol>
