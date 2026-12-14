<script lang="ts">
	import Clip from '#lib/components/figures/Clip.svelte';
	import { dusk } from '#lib/media.js';
	import { refinery } from '#lib/refinery.js';

	// Counted in the repository as it stands; the figures live with the rest of what the page says
	// about refinery.
	type Spec = { value: number; suffix: string; label: string };

	const specs: Spec[] = [
		{ value: refinery.tools, suffix: '', label: 'native tools' },
		{ value: refinery.unsafe, suffix: '', label: 'unsafe blocks' },
		{ value: refinery.tests, suffix: '', label: 'tests' },
		{ value: refinery.lines, suffix: 'k', label: 'lines of Rust' }
	];
</script>

<section class="stats" aria-label="refinery, by the numbers">
	<Clip class="stats-field" sources={dusk} poster="/media/refinery-at-dusk-poster.webp" />
	<div class="wrap pt-10 sm:pt-14">
		<div class="label flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-(--muted)">
			<p>refinery, by the numbers</p>
			<p>as of {refinery.counted}</p>
		</div>
		<ul class="specs mt-4" data-in-children>
			{#each specs as stat (stat.label)}
				<li class="stat">
					<p class="stat-value">
						<!--
							The script counts the figure up, and it starts at zero. The counting span is
							therefore hidden from assistive technology and the true figure is kept beside
							it, so that the number announced is the number that is true.
						-->
						<span data-count={stat.value} data-suffix={stat.suffix} aria-hidden="true">
							{stat.value.toLocaleString('en-US')}{stat.suffix}
						</span>
						<span class="sr-only">{stat.value.toLocaleString('en-US')}{stat.suffix}</span>
					</p>
					<p class="label mt-2 text-(--muted)">{stat.label}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>
