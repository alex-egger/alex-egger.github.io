<script lang="ts">
	import Denoise from '#lib/components/figures/Denoise.svelte';
	import Pipeline from '#lib/components/figures/Pipeline.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { refinery } from '#lib/refinery.js';

	// Two pieces of work, each with what it is, one picture, and where to read more. What refinery
	// can do is in its README, and it runs at the top of the page; this says only what it is.
	const refineryLinks = [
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
					A coding agent that lives in the terminal, built to run on your own machine first. With no
					API key it thinks with a model on the machine and draws with an engine on the CPU, and
					nothing leaves the computer. Around the agent are the parts I care most about: a gate
					where no tool runs until you answer, budgets on turns, tokens and dollars, and swarms of
					subagents whose work lands only after the tests pass. I’m its only author.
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
					PlanSmart <span class="org">· a first pass for building-plan reviewers</span>
				</h3>
				<span class="entry-when">2025 – 2026</span>
			</div>
			<div class="prose mt-3">
				<p>
					Hundreds of pages of drawings in, a compliance report out, every finding tied to its page.
					I was the founding engineer, and for most of its life the only one. The code belongs to
					the company. The story doesn’t need it.
				</p>
				<p><a class="link" href="/plansmart/">How PlanSmart worked →</a></p>
			</div>
		</header>

		<Pipeline />
	</article>
</div>
