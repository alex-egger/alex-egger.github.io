<script lang="ts">
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import Row from '#lib/components/ui/Row.svelte';
	import { site } from '#lib/site.js';

	// The last thing on the page: what I'm looking for, and how to reach me. A reader who has come
	// this far should not have to hunt for an address. The first screen says the short version of
	// the same thing, for the reader who never gets here.
	const links = [
		{ label: 'Email me', href: `mailto:${site.email}` },
		{ label: 'Résumé (PDF)', href: '/alexander-egger-resume.pdf' },
		{ label: 'GitHub ↗', href: site.github }
	];
</script>

<Row label="Contact" index="06">
	<div class="prose">
		<p>
			I’m looking for my next role: AI engineering, in a permanent job or as contract work. Defense,
			manufacturing and banking are where I’d most like to be. I’m open to agentic work anywhere.
			I’m a {site.citizenship}, {site.clearanceEligible}, and open to remote, on-site or relocation.
		</p>
	</div>
	<div class="mt-6">
		<LinkList {links} />
	</div>
</Row>
