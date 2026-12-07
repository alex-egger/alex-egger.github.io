<script lang="ts">
	import './layout.css';
	import Palette from '#lib/components/Palette.svelte';
	import { prefersReducedMotion } from '#lib/motion/env.js';
	import { mountMotion } from '#lib/motion/index.js';
	import { palette } from '#lib/state.svelte.js';
	import { page } from '$app/state';
	import { onNavigate } from '$app/navigation';
	import { site } from '#lib/site.js';
	import type { LayoutProps } from './$types';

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
		{ href: '/notes/', label: 'Notes' }
	];
	const structuredData = {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: site.name,
		url: site.url,
		email: `mailto:${site.email}`,
		jobTitle: 'AI / agent engineer',
		address: { '@type': 'PostalAddress', addressLocality: site.location },
		sameAs: [site.github]
	};
	// The home page is dark all the way down; the reading pages are paper under ink chrome.
	const theme = $derived(page.data.theme ?? 'light');
</script>

<svelte:head>
	<meta property="og:site_name" content={site.name} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={site.url + page.url.pathname} />
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<link
		rel="alternate"
		type="application/rss+xml"
		title="{site.name} · notes"
		href="/rss.xml"
	/>
	<!-- Svelte leaves a non-JavaScript script tag as raw text, so the tag has to go out whole. -->
	{@html `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>`}
</svelte:head>

<div class="site" data-theme={theme}>
	<a
		href="#main"
		class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-3 focus:py-2 focus:text-ink"
	>
		Skip to content
	</a>

	<header class="site-header grain">
		<nav
			aria-label="Main"
			class="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4"
		>
			<a href="/" class="label link text-paper/90 hover:text-paper">Alexander Egger</a>
			<ul class="flex flex-wrap gap-x-6 gap-y-1 sm:gap-x-8">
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
				<li>
					<button
						class="label link text-muted-dark hover:text-paper"
						onclick={() => (palette.open = true)}
						aria-keyshortcuts="/ Control+k"
						title="Commands: press / anywhere"
					>
						<kbd>/</kbd>
						<span class="sr-only">Commands</span>
					</button>
				</li>
				<li>
					<a href={site.github} rel="me" class="label link text-muted-dark hover:text-paper">
						GitHub <span aria-hidden="true">↗</span>
					</a>
				</li>
			</ul>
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
			<p class="label">SvelteKit in TypeScript. No tracking.</p>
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
