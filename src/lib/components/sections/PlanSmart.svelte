<script lang="ts">
	import Clip from '#lib/components/figures/Clip.svelte';

	// The picture the PlanSmart write-up opens with, shown on the home page too. It is an
	// illustration, and it stands on the dark page rather than on the sheet, which takes no dark
	// picture. It carries no caption: the picture is the point, and the link under it says where
	// the story is.
</script>

<section class="plansmart" aria-label="PlanSmart, illustrated">
	<div class="wrap pt-10 sm:pt-14">
		<figure>
			<Clip
				class="plansmart-clip"
				src="/media/plans-read-by-a-lime-light.mp4"
				poster="/media/plans-read-by-a-lime-light-poster.webp"
			/>
		</figure>
		<p class="label mt-4">
			<a class="link" href="/plansmart/">How PlanSmart worked →</a>
		</p>
	</div>
</section>
