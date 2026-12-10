<script lang="ts">
	import Denoise from '#lib/components/figures/Denoise.svelte';
	import Pipeline from '#lib/components/figures/Pipeline.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { refinery } from '#lib/refinery.js';

	// The two pieces of work that have a write-up of their own, each with what it is and where to
	// read more. What refinery can do is in its README, and it runs at the top of the page; this
	// says only what it is. lembas and istari have sections further down the page, so that nothing
	// here is said twice.
	const refineryLinks = [
		{ label: 'How refinery works →', href: '/refinery/' },
		{ label: 'refinery on GitHub ↗', href: refinery.repo },
		{ label: 'What it can do ↗', href: `${refinery.repo}#local-first` }
	];
</script>

<div class="work">
	<article class="entry">
		<header data-in>
			<div class="entry-head">
				<h3 class="entry-title">
					refinery <span class="org">· an open-source coding-agent harness in Rust</span>
				</h3>
				<span class="entry-when">2026</span>
			</div>
			<div class="prose mt-3">
				<p>
					A coding agent that lives in your terminal and runs on your own machine. Give it no API
					key and it still works: a small model on your CPU does the thinking, and it draws pictures
					too — a 512-pixel image in about thirteen seconds, on the same laptop, with nothing
					leaving it. The parts I care most about are the ones that keep it honest. No tool runs
					until you say yes, a run stops when it hits its budget, and a swarm’s work only lands once
					the tests pass. One person has built it so far; issues and pull requests are welcome.
				</p>
			</div>
			<div class="mt-5">
				<LinkList links={refineryLinks} />
			</div>
		</header>

		<Denoise
			src="/media/refinery-lighthouse.webp"
			alt="A lighthouse with its lamp lit, painted in soft brush strokes against a dusk sky of grey, pink and orange cloud."
			caption="A lighthouse at dusk, asked of refinery with no API key anywhere: the model on the machine called the tool, SD-Turbo drew it on a laptop’s CPU, and nothing left the machine. The caption was the model’s own."
			again="Draw it again, from noise"
		/>
	</article>

	<article class="entry">
		<header data-in>
			<div class="entry-head">
				<h3 class="entry-title">
					PlanSmart <span class="org">
						· a platform for building plans, from review through permitting
					</span>
				</h3>
				<span class="entry-when">2025 – 2026</span>
			</div>
			<div class="prose mt-3">
				<p>
					Hundreds of pages of drawings in, a compliance report out, every finding tied to its page.
					I built the validation and permitting rules, the CAD work and the automation that carried
					a set of drawings through review. I was the founding engineer, and for most of its life
					the only one. The code belongs to the company. The story doesn’t need it.
				</p>
				<p><a class="link" href="/plansmart/">How PlanSmart worked →</a></p>
			</div>
		</header>

		<Pipeline />
	</article>
</div>
