<script lang="ts">
	import PageBand from '#lib/components/ui/PageBand.svelte';
	import { analytics, site } from '#lib/site.js';

	/*
	 * What the site keeps about a visit, which is nothing, and what its counter notes. The footer
	 * links here only while the counter is on, and the page is true either way, so it always exists
	 * and says which of the two it is.
	 */
	const title = `Privacy · ${site.name}`;
	const description =
		'What this site keeps about a visit: nothing in the browser, and one line for each page viewed at a counter that sets no cookie.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content="noindex" />
</svelte:head>

<PageBand label="Privacy" title="What this site keeps about a visit" />

<article class="wrap pb-16">
	<div class="prose py-10 sm:py-14">
		<p>
			Nothing, in your browser. This site sets no cookie and writes nothing to your browser’s
			storage, whichever page you open.
		</p>

		{#if analytics.id}
			<p>
				Page views are counted. The counter is <a class="link" href="https://umami.is">Umami</a>,
				hosted, and it works without a cookie: one line for each page viewed. The line holds the
				address of the page and anything after its question mark, the page’s title, the address of
				the page you came from, the country, region and city the request is placed in, the browser,
				the system and the kind of device, the size of the screen and the language the browser asks
				for. It holds no name, and no address that could find you: your IP address is used to place
				the request and to work out a number that stands in for you, and is then dropped, never
				kept. Umami remakes that number every month, by its default setting. That is enough to see
				that a tagged link was opened, and not enough to see who opened it, or to follow you to
				another site. Umami keeps these lines on its own servers, under its own privacy policy.
			</p>
			<p>
				To stay out of the count, set your browser to ask sites not to track you, and nothing is
				sent. A content blocker that stops <code>cloud.umami.is</code> stops it as well, and the site
				reads the same without it.
			</p>
		{:else}
			<p>
				Page views are not counted at the moment. When a counter is switched on, this page will say
				so first.
			</p>
		{/if}

		<p>The pages are served by GitHub Pages, which sees each request as any web host does.</p>
	</div>
	<p class="label">
		<a class="link" href="/">← Home</a>
	</p>
</article>
