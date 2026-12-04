# alex-egger.github.io

Personal site: home, résumé, the PlanSmart write-up, and notes. Static SvelteKit with
Tailwind. The pages are HTML and CSS, and one hand-written script, `static/js/motion.js`
(8 kB, no framework, no build step), animates what is already there: the hero, sections
coming in as they are scrolled to, the clips playing while they are on screen. Nothing is
hidden without it, and with `prefers-reduced-motion` it steps aside entirely.

## Develop

```sh
npm install
npm run dev
```

## Build and preview

```sh
npm run build    # writes ./build
npm run preview
```

## The home page

What it says about refinery is in `src/lib/refinery.ts`: the figures, counted in the repository
(`cargo test`, `wc` over `src`, a grep for `unsafe`), and the three claims. The clips in
`static/media/` were recorded with VHS against a scripted stand-in model and cut to the TUI's
window, 1100×496. The one marked live was recorded with no API key, on the model the TUI runs on
this machine, with its pauses sped up. Every clip has a poster, which is all that shows without
JavaScript or with reduced motion.

## Writing

Notes are Markdown files in `src/content/notes/`, named `YYYY-MM-DD-slug.md`. Each one
exports its metadata from a module script:

```md
<script module>
	export const metadata = {
		title: 'Title',
		description: 'One or two sentences.',
		date: '2026-12-03'
	};
</script>
```

A note becomes `/notes/slug/`, and is picked up by the notes index, the feed and the sitemap.
For a pipeline, use `PipelineDiagram.svelte`: a list of stages that runs across the page on a wide
screen and down a rule on a phone. A small box-drawing diagram can still go in a fenced code block,
so the whitespace survives.

## Publish

`.github/workflows/deploy.yml` builds and deploys on a push to `main`.

1. Create the public repository `alex-egger.github.io` and push `main` to it.
2. In the repository settings, Pages → Source → **GitHub Actions**.
3. Optional: set the repository's homepage to the site URL.
