<script lang="ts">
	// The write-up's pipeline as the diagram itself: seven stages in order, a mark at each, and a
	// note on what happens there. Every word is on the page it sits on. The home page's strip is
	// this, as a teaser.
	const stages = [
		{ name: 'Upload', note: ['a plan set'] },
		{ name: 'Context', note: ['per project'] },
		{ name: 'PDF map-reduce', note: ['per page:', 'tiled vision, cached'] },
		// How many of the forty-nine analyses run, tier by tier. The bar beside each is that share.
		{ name: '49 expert analyses', note: ['tiered bands:'], tiers: [15, 44, 47, 49] },
		{ name: 'Synthesis', note: ['merge + QA passes'] },
		{ name: 'Validators', note: ['annotate, never drop'] },
		{ name: 'Report', note: ['page references'] }
	];

	// The caption names the figure, and has to be pointed at by id for that to happen.
	const uid = $props.id();
</script>

<figure class="diagram" aria-labelledby="{uid}-caption" data-in>
	<ol>
		{#each stages as stage, i (stage.name)}
			<li style="--i: {i}">
				<p class="label">{stage.name}</p>
				<p class="note">
					{#each stage.note as line, j (line)}
						{#if j > 0}<br />{/if}{line}
					{/each}
					{#if stage.tiers}{' '}<span class="sr-only">{stage.tiers.join(' / ')}</span>{/if}
				</p>
				{#if stage.tiers}
					<span class="tiers" aria-hidden="true">
						{#each stage.tiers as n (n)}
							<span class="tier" style="--n: {n}">{n}<i></i></span>
						{/each}
					</span>
				{/if}
			</li>
		{/each}
	</ol>
	<figcaption class="label" id="{uid}-caption">The pipeline, stage by stage.</figcaption>
</figure>
