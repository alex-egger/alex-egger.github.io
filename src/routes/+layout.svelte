<script lang="ts">
	import '../styles/index.css';
	import Palette from '#lib/components/palette/Palette.svelte';
	import { prefersReducedMotion } from '#lib/motion/env.js';
	import { mountMotion } from '#lib/motion/index.js';
	import { palette } from '#lib/state.svelte.js';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import { analytics, site } from '#lib/site.js';
	import type { LayoutProps } from './$types';

	// The two faces the page is set in. They are asked for here, by the same paths the stylesheet
	// uses, so that the browser starts fetching them with the document rather than after it has
	// read the stylesheet and worked out that it needs them.
	import geistUrl from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';
	import geistMonoUrl from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url';

	let { children }: LayoutProps = $props();

	// Once the page is live, and again after every navigation, the movement is mounted afresh.
	$effect(() => {
		void page.url.pathname;
		return mountMotion();
	});

	// One page gives way to the next: the old one lifts away and the new one settles in. A browser
	// without view transitions, or a system that asks for less movement, simply swaps.
	onNavigate((navigation) => {
		if (prefersReducedMotion() || typeof document.startViewTransition !== 'function') return;
		return new Promise((resolve) => {
			try {
				const transition = document.startViewTransition(async () => {
					resolve();
					await navigation.complete;
				});
				// A transition that is called off, in a tab that is not on screen or by a second
				// navigation on the heels of the first, lets the page go on as if there had been
				// none, and says nothing about it.
				transition.ready.catch(() => {});
				transition.updateCallbackDone.catch(() => {});
				transition.finished.catch(resolve);
			} catch {
				resolve();
			}
		});
	});

	const nav = [
		{ href: '/resume/', label: 'Résumé' },
		{ href: '/plansmart/', label: 'PlanSmart' },
		{ href: '/refinery/', label: 'refinery' }
	];
	const structuredData = {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: site.name,
		url: site.url,
		email: `mailto:${site.email}`,
		jobTitle: 'AI / agent engineer',
		description: site.description,
		address: { '@type': 'PostalAddress', addressLocality: site.location },
		/* The résumé's own Skills section, as the things a search may ask about. */
		knowsAbout: [
			'Python',
			'Rust',
			'TypeScript',
			'SQL',
			'AI agents',
			'Large language model inference',
			'PostgreSQL',
			'Docker'
		],
		sameAs: [site.github]
	};

	/*
	 * Every page here is built ahead of time, so the next one is already on the server: the
	 * browser is told to fetch it as soon as the pointer rests on a link to it. Nothing is
	 * prefetched that the visitor has not shown an interest in, and nothing off the site is.
	 */
	const speculation = {
		prefetch: [
			{
				source: 'document',
				where: {
					and: [{ href_matches: '/*' }, { not: { selector_matches: '[download]' } }]
				},
				eagerness: 'moderate'
			}
		]
	};
	// Every page is the same black surface, so there is no theme to choose between.
</script>

<svelte:head>
	<meta property="og:site_name" content={site.name} />
	<!-- og:type is not set here: a page says what it is, so that the write-ups can be articles. -->
	<meta property="og:url" content={site.url + page.url.pathname} />
	<!--
		The one address this page is meant to be found at, whatever else points at it: a query
		string, or the plain-text and PDF twins of a page that has an address of its own.
	-->
	<link rel="canonical" href={site.url + page.url.pathname} />
	<meta name="twitter:card" content="summary_large_image" />
	<!--
		The picture a preview shows is each page's own, said in its own head through PreviewImage,
		so that a preview of the résumé is not a picture of refinery's terminal.
	-->
	<!--
		The mark in every size that asks for one: PNG for the browsers that do not draw an SVG
		icon, the SVG for the ones that do, and the touch icon, which is square because iOS rounds
		it for itself.
	-->
	<link rel="icon" href="/favicon-32x32.png" sizes="32x32" type="image/png" />
	<link rel="icon" href="/favicon-16x16.png" sizes="16x16" type="image/png" />
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<link rel="alternate" type="application/rss+xml" title="{site.name} · writing" href="/rss.xml" />
	<link rel="preload" href={geistUrl} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={geistMonoUrl} as="font" type="font/woff2" crossorigin="anonymous" />
	<!-- Svelte leaves a non-JavaScript script tag as raw text, so the tag has to go out whole. -->
	{@html `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>`}
	{@html `<script type="speculationrules">${JSON.stringify(speculation)}</script>`}
	{#if analytics.id}
		<!--
			The counter's script, once, in the document the server sends. It goes out whole like the two
			above it. It keeps its own watch on the address, so a change of page on the client is counted
			without anything here being mounted again. A browser that asks not to be tracked is left out
			of the count, and so is any address that is not the site's own.
		-->
		{@html `<script defer src="${analytics.script}" data-website-id="${analytics.id}" data-do-not-track="true" data-domains="${analytics.host}"></script>`}
	{/if}
</svelte:head>

<div class="site">
	<a
		href="#main"
		class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-3 focus:py-2 focus:text-ink"
	>
		Skip to content
	</a>

	<!--
		The chrome is a pill: a rounded glass surface behind the nav, standing 0.75rem in from the top
		and both sides of the window at every width. On the home page the page opens under it, so the
		class below lifts the header out of the flow; on every other page the header keeps its place
		at the top of the document and the pill condenses out of nothing as the page scrolls.
	-->
	<header class="site-header grain" class:site-header-overlay={page.url.pathname === '/'}>
		<nav aria-label="Main" class="chrome-nav wrap">
			<a href="/" class="label link text-paper/90 hover:text-paper">Alexander Egger</a>
			<!--
				On a phone the pill holds two rows: the name, the GitHub link and Email me on the first,
				the pages and the commands key on the second. From the small size up it is one line, and
				the GitHub link stands back in among the pages, so it is in the markup twice and only one
				of the two is ever showing. Each is where it is read: the focus order follows the rows on
				a phone and the one line on a wider page.
			-->
			<a
				href={site.github}
				rel="me"
				class="chrome-github label link text-muted-dark hover:text-paper"
			>
				GitHub <span aria-hidden="true">↗</span>
			</a>
			<ul class="chrome-pages">
				{#each nav as item (item.href)}
					<li>
						<a
							href={item.href}
							class="label link text-muted-dark hover:text-paper"
							aria-current={page.url.pathname === item.href ? 'page' : undefined}
						>
							{item.label}
						</a>
					</li>
				{/each}
				<!--
					The command's own word stands beside the key, hidden by the stylesheet, so that a
					screen without a keyboard can show the word instead of a key it cannot press. On a
					phone the stylesheet leaves the button out altogether: every place the palette goes
					is on the first screen already, and answering it means typing. It stands back under
					46rem on every screen too, where the row has no room for it. The word is
					aria-hidden: the sr-only span is the button's name at every width.
				-->
				<li class="chrome-commands">
					<button
						class="label link text-muted-dark hover:text-paper"
						onclick={() => (palette.open = true)}
						aria-keyshortcuts="/ Control+k"
						title="Commands: press / anywhere"
					>
						<kbd>/</kbd>
						<span class="chrome-commands-word" aria-hidden="true">Commands</span>
						<span class="sr-only">Commands</span>
					</button>
				</li>
				<li class="chrome-github-late">
					<a href={site.github} rel="me" class="label link text-muted-dark hover:text-paper">
						GitHub <span aria-hidden="true">↗</span>
					</a>
				</li>
			</ul>
			<a href="mailto:{site.email}" class="chrome-cta">Email me</a>
		</nav>
		<div class="progress" aria-hidden="true"></div>
	</header>

	<main id="main">
		{@render children()}
	</main>

	<Palette />

	<footer class="site-footer">
		<div
			class="wrap flex flex-col gap-2 py-10 sm:flex-row sm:items-baseline sm:justify-between sm:gap-x-8"
		>
			<p class="label sm:whitespace-nowrap">© {new Date().getFullYear()} {site.name}</p>
			<p class="label">
				{#if analytics.id}
					SvelteKit in TypeScript. No cookies. <a class="link" href="/privacy/">
						What the counter notes
					</a>.
				{:else}
					SvelteKit in TypeScript. No tracking.
				{/if}
			</p>
			<p class="label sm:whitespace-nowrap">
				<a class="link" href="mailto:{site.email}">Email</a>
				<span aria-hidden="true"> · </span>
				<a class="link" href={site.github}>GitHub</a>
				<span aria-hidden="true"> · </span>
				<a class="link" href="/rss.xml">RSS</a>
			</p>
		</div>
	</footer>
</div>
