<script lang="ts">
	import Row from '#lib/components/ui/Row.svelte';
	import { site } from '#lib/site.js';

	// The four tiles of the work section, in the order they are read. Two of them have a page of
	// their own, and those put the picture, the name and the line inside one link to that page,
	// with the further links under it. lembas and istari have no page yet, so their name and line
	// stand outside any link and GitHub leads the list instead. The styles live in tiles.css.
	//
	// Each tile opens on a picture drawn as pixel art on one grid, so that the four read as a set:
	// the last three were drawn with the first as their style reference and then set on its grid.
	type TileLink = { label: string; href: string };

	type Tile = {
		name: string;
		line: string;
		// Where the tile's one big link goes. Left out for the two tiles that have no page of
		// their own yet.
		href?: string;
		// The picture above the words, in the sizes it is kept in.
		picture: {
			src: string;
			srcset?: string;
			sizes?: string;
			width: number;
			height: number;
			alt: string;
		};
		links: TileLink[];
	};

	// The files a tile's picture is kept in: every one is 16 to 10 and comes 800 and 1280 wide.
	const picture = (name: string) => ({
		src: `/media/tile-${name}-1280.webp`,
		srcset: `/media/tile-${name}-800.webp 800w, /media/tile-${name}-1280.webp 1280w`,
		sizes: '(min-width: 40rem) 50vw, 100vw',
		width: 1280,
		height: 800
	});

	const tiles: Tile[] = [
		{
			name: 'refinery',
			line: 'An open-source coding agent in Rust that runs in your terminal.',
			href: '/refinery/',
			picture: {
				...picture('refinery'),
				alt: 'Illustration: a refinery at night drawn as a pixel-art skyline, its warm yellow windows lit and reflected in the water.'
			},
			links: [
				{ label: 'How it works →', href: '/refinery/' },
				{ label: 'GitHub ↗', href: site.refinery }
			]
		},
		{
			name: 'PlanSmart',
			line: 'A platform for building plans, from review through permitting.',
			href: '/plansmart/',
			picture: {
				...picture('plansmart'),
				alt: 'Illustration: a tower crane over the steel frame of a building at night, drawn as pixel art, its work lamps lit and reflected in the water.'
			},
			links: [{ label: 'How it worked →', href: '/plansmart/' }]
		},
		{
			name: 'lembas',
			line: 'MCP servers in Rust that tell a model about the machine it runs on.',
			picture: {
				...picture('lembas'),
				alt: 'Illustration: an open computer tower drawn as pixel art, one green lamp lit inside it and reflected on the floor.'
			},
			links: [
				{ label: 'GitHub ↗', href: site.lembas },
				{ label: 'What an answer costs ↗', href: `${site.lembas}#what-an-answer-costs` }
			]
		},
		{
			name: 'istari',
			line: 'Local agents on llama.cpp, built to measure what a machine can actually serve.',
			picture: {
				...picture('istari'),
				alt: 'Illustration: a graphics card rig on a workbench drawn as pixel art, three green terminals beside it and a llama standing in the doorway.'
			},
			links: [
				{ label: 'GitHub ↗', href: site.istari },
				{ label: 'The measurements ↗', href: `${site.istari}/tree/main/bench-results` }
			]
		}
	];
</script>

<!--
	The face of a tile: the picture, the name and the one line, in that order. It is the same
	whether or not the tile has a page of its own to open.
-->
{#snippet face(tile: Tile)}
	<img
		class="tile-picture"
		src={tile.picture.src}
		srcset={tile.picture.srcset}
		sizes={tile.picture.sizes}
		alt={tile.picture.alt}
		width={tile.picture.width}
		height={tile.picture.height}
		loading="lazy"
		decoding="async"
	/>
	<h3 class="tile-name">{tile.name}</h3>
	<p class="tile-line">{tile.line}</p>
{/snippet}

<Row label="The work" index="03" wide>
	<!--
		The reveal flag goes on the list's items rather than on the articles: it staggers by
		sibling order, and the items are the siblings. The article comes with it.
	-->
	<ul class="tiles">
		{#each tiles as tile (tile.name)}
			<li data-in>
				<article class="tile">
					{#if tile.href}
						<a class="tile-open" href={tile.href}>{@render face(tile)}</a>
					{:else}
						{@render face(tile)}
					{/if}
					<ul class="tile-links label">
						{#each tile.links as link (link.href)}
							<li><a class="link" href={link.href}>{link.label}</a></li>
						{/each}
					</ul>
				</article>
			</li>
		{/each}
	</ul>
</Row>
