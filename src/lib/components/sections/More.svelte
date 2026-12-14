<script lang="ts">
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import Row from '#lib/components/ui/Row.svelte';
	import { site } from '#lib/site.js';

	// The two projects that have no write-up of their own. Each gets a paragraph and the one
	// measurement that explains it; the rest is in the repositories, which is where the links go.
	// What each one has not built yet is said here too, the way the repositories say it.
	const lembasLinks = [
		{ label: 'lembas on GitHub ↗', href: site.lembas },
		{ label: 'What an answer costs ↗', href: `${site.lembas}#what-an-answer-costs` }
	];
	const istariLinks = [
		{ label: 'istari on GitHub ↗', href: site.istari },
		{ label: 'The raw measurements ↗', href: `${site.istari}/tree/main/bench-results` }
	];
</script>

<Row label="Also building" index="03">
	<div class="also">
		<article class="entry">
			<h3 class="entry-title">lembas <span class="org">· MCP servers in Rust</span></h3>
			<div class="prose mt-3">
				<p>
					lembas tells a model about the machine it's running on. Its servers read the kernel's own
					files under <code>/proc</code> and <code>/sys</code>, so there's nothing to inject into
					and they don't depend on which command-line tools are installed. The point is how small
					the answer is. Asking <code>lscpu</code> for the same information prints 3,996 bytes. lembas
					answers in 236. There are nine tools and 62 tests so far. lembas-machine works today, and the
					other crates are still typed stubs.
				</p>
			</div>
			<div class="mt-5">
				<LinkList links={lembasLinks} />
			</div>
		</article>

		<article class="entry">
			<h3 class="entry-title">istari <span class="org">· local agents on llama.cpp</span></h3>
			<div class="prose mt-3">
				<p>
					I built istari to measure what a machine can actually serve: which weights fit, which
					models really call tools, and how throughput scales. I measured six models on this laptop.
					Two of them failed the tool-calling gate, which is why I no longer keep their weights. The
					agent, the benchmark, the builder and the scheduler are built. A swarm of builders isn't.
				</p>
			</div>
			<div class="mt-5">
				<LinkList links={istariLinks} />
			</div>
		</article>
	</div>
</Row>

<style>
	/*
	 * One under the other where the column is narrow, and side by side where there is room for two
	 * paragraphs of this length. The gap does the spacing in both, so the rule that spaces one
	 * entry after another on the résumé is stood down here: in two columns it would pull the second
	 * entry's top below the first's.
	 */
	.also {
		display: grid;
		gap: 2.25rem;
	}
	.also :global(.entry + .entry) {
		margin-block-start: 0;
	}
	@media (min-width: 72rem) {
		.also {
			grid-template-columns: 1fr 1fr;
			column-gap: 4rem;
		}
	}
</style>
