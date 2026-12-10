<script lang="ts">
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { site } from '#lib/site.js';

	// A page that is not part of the site: two generated video candidates, at the size they would
	// be seen at, so that either can be judged before it is given a place. It is linked from
	// nowhere, asks not to be indexed, and goes before the site is published.
	const candidates = [
		{
			src: '/media/plans-read-by-a-lime-light.mp4',
			poster: '/media/plans-read-by-a-lime-light-poster.jpg',
			title: 'A · plans read by a lime light',
			aimed: 'the PlanSmart write-up, as its opener',
			note: 'A near-black drafting table from above. A lime line sweeps left to right and the floor plan lights behind it; a second pass travels back over the lit sheet, and the lines dim to dark paper.'
		},
		{
			src: '/media/refinery-at-dusk.mp4',
			poster: '/media/refinery-at-dusk-poster.jpg',
			title: 'B · a refinery at dusk',
			aimed: 'behind the Stats band on the home page',
			note: 'Silhouetted towers over dark water, one lime signal light with its reflection, steam drifting. The sky is a dusk navy rather than the black of the page. The light pulses about once every three seconds.'
		}
	];
</script>

<svelte:head>
	<title>Review · {site.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PageBand label="Review · not part of the site" title="Two generated video candidates" />

<article class="wrap pb-16">
	<div class="py-10 sm:py-14">
		<p class="max-w-3xl text-lg leading-relaxed text-muted-dark">
			Both are MiniMax-H3 at 768P, fifteen seconds and 16:9, and the copies here carry no audio: it
			is stripped from the files the site uses. Nothing here plays on its own: the controls are
			yours.
		</p>
		{#each candidates as candidate (candidate.src)}
			<figure class="mt-12">
				<!--
					A video on a page is asked for a captions track, and there is nothing to caption: these
					copies carry no audio at all.
				-->
				<!-- svelte-ignore a11y_media_has_caption -->
				<video
					class="w-full"
					controls
					playsinline
					preload="metadata"
					poster={candidate.poster}
					width="1344"
					height="768"
					src={candidate.src}
				></video>
				<figcaption class="mt-4">
					<p class="label flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
						<span>{candidate.title}</span>
						<span>{candidate.aimed}</span>
					</p>
					<p class="mt-2 max-w-3xl text-muted-dark">{candidate.note}</p>
				</figcaption>
			</figure>
		{/each}
	</div>
</article>
