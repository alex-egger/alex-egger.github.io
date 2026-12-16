<script lang="ts">
	import Denoise from '#lib/components/figures/Denoise.svelte';
	import Draws from '#lib/components/figures/Draws.svelte';
	import Demo from '#lib/components/terminal/Demo.svelte';
	import LinkList from '#lib/components/ui/LinkList.svelte';
	import { demo } from '#lib/media.js';
	import { refinery } from '#lib/refinery.js';

	// refinery on screen, as it was recorded: the proof, right under the claim. The take is the
	// product shot and is given nearly the whole width. Under it stands the one definition the page
	// needs, since the headline names a harness without saying what one is, and beside that a
	// drawing the agent made on its own machine, which is the other thing a recording cannot show.
	// Under the definition again, Draws widens that one drawing into what it was part of: eleven
	// more pictures asked for in plain words on the same machine, each with the transcript of the
	// ask beside it, and the four clauses of the definition each shown at work beneath them.
	// What refinery can do is in its README; this says only what it is.
	const links = [
		{ label: 'How refinery works →', href: '/refinery/' },
		{ label: 'refinery on GitHub ↗', href: refinery.repo }
	];

	// The definition's four moves, drawn in the order they run. The pictures are the work tiles'
	// pixel art and carry no words of their own: each line is set here. Every one is 16 to 10 and
	// comes 800 and 1280 wide.
	const chain = [
		{
			word: 'Sense',
			name: 'sense',
			line: 'The mast sweeps the plant and sees what is there.',
			alt: 'Illustration: a radar mast at the edge of a plant at night, drawn as pixel art, a wide fan of lime light sweeping from its dish across the pipe racks, amber lamps along them and reflected in dark water.'
		},
		{
			word: 'Plan',
			name: 'plan',
			line: 'The beam has one path, chosen before it moves.',
			alt: 'Illustration: a tower crane at night lowering a steel beam toward the frame of a building along a dotted lime line, drawn as pixel art, work lamps lit on the crane and the frame and reflected in the water.'
		},
		{
			word: 'Effect',
			name: 'effect',
			line: 'The arm welds one seam, then stops.',
			alt: 'Illustration: a dark robot arm welding a seam in a steel plate, drawn as pixel art, a lime-white arc and sparks at its torch and a lit work lamp on a stand at each side.'
		},
		{
			word: 'Verify',
			name: 'verify',
			line: 'The swarm circles the stack to see that it holds.',
			alt: 'Illustration: a swarm of drones drawn as small lime lights circling one tall chimney of a plant at night, drawn as pixel art, the plant’s amber lamps lit and reflected in the water.'
		}
	];
</script>

<section id="demo" class="product" data-section="01 · refinery" aria-label="refinery">
	<Demo
		wide
		class="product-take"
		sources={demo}
		poster="/media/refinery-demo-poster.webp"
		alt="refinery in a terminal: it opens on a full-screen factory scene that fades as the prompt is typed; a prompt typed with an @ mention, the agent's first read waiting for an answer, then a table that maps the crate; a fan-out starts three research subagents, one per layer of the crate, each in its own git worktree; and a shell command asks before it runs and prints three commits."
	/>

	<div class="wrap product-notes">
		<p class="product-lead" data-in>
			A harness is the code around a model: which tools it can call, what it has to ask before
			doing, how much it’s allowed to spend, and how you know the job actually got done.
		</p>
		<div class="product-side" data-in>
			<LinkList {links} />
			<Denoise
				src="/media/refinery-lighthouse.webp"
				alt="A lighthouse with its lamp lit, painted in soft brush strokes against a dusk sky of grey, pink and orange cloud."
				caption="A lighthouse at dusk, asked of refinery with no API key anywhere: the model on the machine called the tool, SD-Turbo drew it on a laptop’s CPU, and nothing left the machine. The caption was the model’s own."
				again="Draw it again, from noise"
			/>
		</div>
	</div>

	<Draws />

	<div class="wrap-wide">
		<ol
			class="chain"
			data-in-children
			aria-label="The chain in four pictures: sense, plan, effect, verify"
		>
			{#each chain as step (step.name)}
				<li>
					<figure class="chain-step">
						<img
							class="chain-picture"
							src="/media/tile-chain-{step.name}-1280.webp"
							srcset="/media/tile-chain-{step.name}-800.webp 800w, /media/tile-chain-{step.name}-1280.webp 1280w"
							sizes="(min-width: 80rem) 19.5rem, 50vw"
							alt={step.alt}
							width="1280"
							height="800"
							loading="lazy"
							decoding="async"
						/>
						<figcaption class="chain-caption">
							<span class="label chain-word">{step.word}</span>
							{step.line}
						</figcaption>
					</figure>
				</li>
			{/each}
		</ol>
	</div>
</section>
