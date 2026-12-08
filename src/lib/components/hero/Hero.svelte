<script lang="ts">
	import Terminal from '#lib/components/terminal/Terminal.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { sessions } from '#lib/sessions.js';
	import { site } from '#lib/site.js';
	import HeroField from './HeroField.svelte';

	// Where the home page opens: what I do, in one sentence the headline sets up, and then the
	// terminal, which is the proof. The light behind it is in HeroField.
	const links = [
		{ label: 'refinery on GitHub ↗', href: site.refinery },
		{ label: 'Email', href: `mailto:${site.email}` },
		{ label: 'Résumé', href: '/resume/' }
	];
</script>

<section class="hero grain">
	<HeroField />

	<div class="wrap pt-8 sm:pt-12">
		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2" data-in>
			<p class="tag">AI / agent engineer</p>
			<p class="tag tabular-nums">39.10° N · 94.58° W</p>
		</div>
		<h1 class="display mt-6" data-decode>
			<span class="block">A language model</span>
			<span class="block">is not a product.</span>
			<span class="block">
				<span class="sm:inline">The system</span>
				<span class="block sm:inline">around it is.</span>
			</span>
		</h1>
		<p class="mt-7 max-w-3xl text-lg leading-relaxed text-muted-dark sm:text-xl" data-in>
			I’m a software engineer in Kansas City who ships AI systems end to end. I was the founding
			engineer of PlanSmart, a plan-review platform, and I write
			<a class="link" href={site.refinery}>refinery</a>, an open-source coding agent in Rust. I
			design for what production exposes: runaway outputs, hung jobs, cost per page.
		</p>
		<div class="mt-8">
			<LinkList {links} reveal />
		</div>
	</div>

	<Terminal
		wide
		class="mt-8 sm:mt-10"
		{sessions}
		caption="refinery, replayed · the y is yours"
		note="real sessions, byte for byte"
	/>
</section>
