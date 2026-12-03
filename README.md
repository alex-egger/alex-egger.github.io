# alex-egger.github.io

Personal site: home, résumé, the PlanSmart write-up, and notes. Static SvelteKit with
Tailwind. The pages are HTML and CSS, and one hand-written script, `static/js/motion.js`
(7 kB, no framework, no build step), animates what is already there: the hero, sections
coming in as they are scrolled to, the clip playing while it is on screen. Nothing is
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
