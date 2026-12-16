<script lang="ts">
	import Film from '#lib/components/figures/Film.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { threeWays } from '#lib/media.js';
	import { site } from '#lib/site.js';

	// The last thing on the page: what I'm looking for, and how to reach me, beside the plant read
	// three ways, as a plan, as a terminal and as a swarm, which are the three things the work on
	// this page is. The film stood behind the first screen until the reel did, and then behind these
	// words, shaded until it was nearly gone; in a surface of its own it is seen, and the words stand
	// on ink. A reader who has come this far should not have to hunt for an address. The first screen
	// says the short version of the same thing, for the reader who never gets here.
	const links = [
		{ label: 'Email me', href: `mailto:${site.email}` },
		{ label: 'Résumé (PDF)', href: '/alexander-egger-resume.pdf' },
		{ label: 'GitHub ↗', href: site.github }
	];
</script>

<section class="closing" data-section="07 · Contact" aria-label="Contact">
	<div class="closing-film">
		<Film
			sources={threeWays}
			poster="/media/plant-three-ways-poster.webp"
			posterTall="/media/plant-three-ways-poster-tall.webp"
		/>
	</div>

	<div class="wrap closing-card">
		<p class="tag" data-in>Contact</p>
		<h2 class="closing-lead" data-in>
			I’m looking for my next role: AI engineering, in a permanent job or as contract work.
		</h2>
		<p class="closing-rest" data-in>
			Defense, manufacturing and banking are where I’d most like to be. I’m open to agentic work
			anywhere. I’m a {site.citizenship}, {site.clearanceEligible}, and open to remote, on-site or
			relocation.
		</p>
		<div data-in>
			<LinkList {links} />
		</div>
	</div>
</section>
