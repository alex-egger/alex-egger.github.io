<script lang="ts">
	import Film from '#lib/components/figures/Film.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { heroCard, heroReel } from '#lib/media.js';
	import { site } from '#lib/site.js';

	// Where the home page opens: a title card over the site's reel, which runs under the header to
	// the very top of the window. The card stands over the flight and the ship, the first seconds,
	// and then steps aside so the reel is seen whole; it comes back when the reel goes round again.
	// The name, the email and the résumé stay in the pill the whole time, so a reader who arrives in
	// the middle of the reel still has the way on. The card is the craft in one line, the one fact a
	// reader scanning for a fit wants first, and where to go from here, all of it centred: the tag
	// at the top of the screen, the words at its foot, and the two round controls at the corners in
	// between. The story that used to stand here is where each of its sentences belongs now: the
	// harness is defined under the terminal, and what goes wrong has a screen of its own.
	const links = [
		{ label: 'refinery on GitHub ↗', href: site.refinery },
		{ label: 'Email', href: `mailto:${site.email}` },
		{ label: 'Résumé', href: '/resume/' }
	];

	/*
	 * The four things a reader scanning for a fit wants before the story: where, that no visa is
	 * needed, how long, and in what. They used to sit at the foot of the page, below the work. The
	 * clearance line waits down there for the reader it is meant for: up here it told everyone
	 * else that this is a defense candidate.
	 */
	const facts = [
		site.location,
		site.citizenship,
		`In software since ${site.since}`,
		'Rust and Python'
	];

	// Where the film is, kept current while it plays. The film opens on the flight and stays
	// there for a visitor it is a still for, so that visitor reads the card over it.
	let seconds = $state(0);

	// Whether the film may play here at all. It is the film's to say: it may not, for a visitor who
	// has asked for less movement or whose line is slow, and then there is no film to stop.
	let live = $state(false);

	// Set by the visitor. A film that goes round for as long as the page is open is one a reader
	// should be able to stop.
	let held = $state(false);

	// Whether the card has stepped aside: the reel is nearly through the ship, and is running. Held,
	// the screen is a still again and the card belongs on it.
	const cleared = $derived(seconds >= heroCard.clearsAt && !held);

	// The same function for the film's whole life, so that nothing downstream rebinds per frame.
	function onTime(at: number) {
		seconds = at;
	}
</script>

<section class="hero grain">
	<Film
		class="hero-film"
		sources={heroReel}
		poster="/media/hero-reel-poster.webp"
		posterTall="/media/hero-reel-poster-tall.webp"
		{held}
		bind:live
		ontime={onTime}
	/>
	<!--
		The card's shade goes with the card: while the card stands it keeps the words readable over
		any frame, and once the card has stepped aside the reel is seen as it was drawn. The veil
		stays: a little dark under the pill and above the two round controls, which have to read over
		any frame too.
	-->
	<div class="hero-shade" class:is-cleared={cleared} aria-hidden="true"></div>
	<div class="hero-veil" aria-hidden="true"></div>

	<!--
		The card fades and comes back, and is never taken out of the page: the heading and the links
		stay where a screen reader and the keyboard find them, and a link that is focused brings the
		whole card back into sight.
	-->
	<div class="hero-card" class:is-cleared={cleared}>
		<div class="hero-head">
			<p class="tag" data-in>AI / agent engineer</p>
		</div>

		<div class="hero-words">
			<!--
				The one line on the site that has to stand on its own, set large and no heavier than
				the page titles: at their weight it read as a heading rather than as a claim. It is two
				sentences, and balance keeps one to a line wherever two lines fit.
			-->
			<h1 class="display-xl" data-decode>I build agent harnesses. The model is the easy part.</h1>

			<!--
				The foot of the card, centred: the "open to" line, then the links, then the facts as
				one small row at the foot of the screen, above the two round controls at the corners.
			-->
			<div class="hero-foot">
				<p class="hero-open" data-in>
					<span class="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
					Open to AI engineering roles and contract work. Remote, on-site, or relocated. Flexible on the
					rest.
				</p>
				<div class="hero-links" data-in>
					<LinkList {links} />
				</div>
				<!-- The row's own layout lives in the .facts rule, so that a short screen can hide the line whole. -->
				<ul class="facts" aria-label="At a glance" data-in>
					{#each facts as fact, at (fact)}
						<li class="flex items-center">
							<!--
								The dots part facts that share a line. On a phone few of them do, and a dot that
								began a line on its own read as a stray mark, so there the space does it alone.
							-->
							{#if at > 0}<span class="mr-3 hidden select-none sm:inline" aria-hidden="true">
									·
								</span>{/if}
							{fact}
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>

	<!--
		The cue follows the fold down to the proof. It has no business on a phone, where the card's
		links end at the fold already, so the stylesheet keeps it off phones in either hand:
		upright by width, on their side by height.
	-->
	<a class="hero-cue" href="#demo">
		<span aria-hidden="true">↓</span>
		<span class="sr-only">Scroll to the demo</span>
	</a>

	<!--
		The film's hold, at the foot right corner of the screen and out of the words' way. Only
		while there is a film to stop: where it is a still already, the control would say the page
		had already said it. The glyph is the picture of what the press does; the name on the
		button is the thing itself.
	-->
	{#if live}
		<button
			class="hero-hold"
			onclick={() => (held = !held)}
			aria-label={held ? 'Play the film' : 'Pause the film'}
		>
			<span aria-hidden="true">{held ? '▶' : '❚❚'}</span>
		</button>
	{/if}
</section>
