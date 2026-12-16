<script lang="ts">
	import { onMount } from 'svelte';
	import Denoise from '#lib/components/figures/Denoise.svelte';
	import { clauses, draws, reading, session } from '#lib/draws.js';

	// The eleven pictures refinery drew when it was asked in plain words, with the transcript of
	// each ask beside its picture, and the four clauses of the definition each shown at work. Every
	// line of the transcript is copied from the session's scrollback and is set here as it was
	// given: nothing is reworded, shortened or re-punctuated. The picture resolves out of noise,
	// which is the point: each one was drawn from noise too.
	//
	// The second ask is the one shown before the page is mounted, since with no script there are no
	// buttons to choose with and the row of pictures carries only their alt texts. The chooser is
	// rendered after mount, and choosing one swaps the transcript, the caption line and the
	// picture, whose pass replays because the picture itself has changed.

	// Which ask is on show: an index into the eleven draws, with the reading as the twelfth.
	let chosen = $state(1);
	// The chooser exists only once there is a browser to click in.
	let mounted = $state(false);

	onMount(() => {
		mounted = true;
	});

	// The chooser's twelve: the eleven asks in the order they were made, then the reading under the
	// name it goes by, showing the picture it read.
	type Choice = {
		entry: number;
		name: string;
		thumb: string;
		alt: string;
		thumbWidth: number;
		thumbHeight: number;
	};

	// The chooser carries the small copy of each picture: squares at 256, the wide ones at 288 by 192.
	function thumbSize(draw: { width: number; height: number }) {
		return draw.width === draw.height
			? { thumbWidth: 256, thumbHeight: 256 }
			: { thumbWidth: 288, thumbHeight: 192 };
	}

	const choices: Choice[] = [
		...draws.map((draw, index) => ({
			entry: index,
			name: draw.name,
			thumb: `${draw.image}-256.webp`,
			alt: draw.alt,
			...thumbSize(draw)
		})),
		{
			entry: draws.length,
			name: 'look again',
			thumb: `${draws[reading.draw].image}-256.webp`,
			alt: draws[reading.draw].alt,
			...thumbSize(draws[reading.draw])
		}
	];

	// The picture on the right: the chosen ask's own, and for the reading, the picture it read.
	const picture = $derived(chosen < draws.length ? draws[chosen] : draws[reading.draw]);

	// The line under it: the model's own caption in quotes, then the seconds the tool gave. The
	// first call's own figure carried the fetching of the model, and its line is the one that says so.
	// For the reading the picture is the one it read, and its line gives both times.
	const note = $derived(
		chosen === draws.length
			? `"${picture.caption}" · ${picture.took.toFixed(1)} s to draw, ${reading.took.toFixed(1)} s to read`
			: `"${picture.caption}" · ${picture.took.toFixed(1)} s` +
					(chosen === 0 ? ', the first picture, which also fetched the model' : '')
	);

	// The pieces of a clause's text, cut on the backticks: the odd pieces are the names of tools and
	// of messages, and are set in the mono face the way the prose sets code.
	function pieces(shown: string): { text: string; mono: boolean }[] {
		return shown.split('`').map((text, index) => ({ text, mono: index % 2 === 1 }));
	}
</script>

<section class="wrap-wide draws" aria-label="What refinery drew, asked in plain words">
	<div class="draws-head" data-in>
		<p class="label text-(--muted)">Asked of refinery, on this machine</p>
		<p class="label normal-case text-(--muted)">
			{session.model} · {session.provider} · {session.tools} tools · {session.spend}
		</p>
	</div>

	<div class="draws-intro prose" data-in>
		<p>
			The lighthouse was not the only thing it drew. On 15 December 2026 a session of refinery on
			this laptop, its provider set to local, was asked for eleven pictures in plain words: its own
			model wrote each prompt and called <code>image_gen</code> for it, and SD-Turbo drew each one on
			the CPU, most in about fifteen seconds. No key was used and nothing left the machine. The last of
			the eleven was asked for in the words the first one began with, and it came out as another lighthouse
			altogether: every picture is drawn from noise, and no two are alike.
		</p>
	</div>

	<div class="draws-body" data-in>
		<!-- The transcript, as a pane of the terminal the take above shows. -->
		<div class="draws-ask">
			<p class="tag draws-tag">the ask</p>
			<div class="draws-pane">
				{#if chosen < draws.length}
					{@const draw = draws[chosen]}
					<div class="draws-group">
						<span class="draws-line draws-line-ask">
							<span class="draws-prompt" aria-hidden="true">❯ </span>{draw.request}
						</span>
						<span class="draws-line draws-line-call">
							<span class="draws-mark" aria-hidden="true">● </span>{draw.call.slice(2)}
						</span>
					</div>
					<div class="draws-group">
						{#each draw.record as line, index (index)}
							{#if line.startsWith('took:')}
								<span class="draws-line draws-line-took">
									took: "<span class="draws-mark">{line.slice(7, -1)}</span>"
								</span>
							{:else}
								<span class="draws-line draws-line-record">{line}</span>
							{/if}
						{/each}
					</div>
					{#if draw.reply.length > 0}
						<div class="draws-group">
							{#each draw.reply as line, index (index)}
								<span class="draws-line draws-line-reply">{line}</span>
							{/each}
						</div>
					{/if}
				{:else}
					<div class="draws-group">
						<span class="draws-line draws-line-ask">
							<span class="draws-prompt" aria-hidden="true">❯ </span>{reading.request}
						</span>
						<span class="draws-line draws-line-call">
							<span class="draws-mark" aria-hidden="true">● </span>{reading.call.slice(2)}
						</span>
					</div>
					<div class="draws-group">
						<span class="draws-line draws-line-record">{reading.result}</span>
						<span class="draws-line draws-line-record">{reading.caution}</span>
					</div>
					<div class="draws-group">
						<span class="draws-line draws-line-reply">{reading.answer}</span>
					</div>
				{/if}
			</div>
		</div>

		<!-- The picture, drawn out of noise, with the caption line under it. -->
		<div class="draws-shown">
			<div class="draws-picture">
				<Denoise
					src={`${picture.image}-512.webp`}
					alt={picture.alt}
					width={picture.width}
					height={picture.height}
				/>
				<p class="draws-picture-note">{note}</p>
			</div>
		</div>

		<!-- The chooser: twelve small copies under both, the chosen one ticked in the state colour. -->
		<div class="draws-chooser" role="group" aria-label="The twelve asks">
			{#each choices as choice, index (choice.entry)}
				<div class="draws-choice">
					{#if mounted}
						<button
							class="draws-pick"
							type="button"
							onclick={() => (chosen = choice.entry)}
							aria-label="Show the ask: {choice.name}"
							aria-pressed={index === chosen}
						>
							<img
								src={choice.thumb}
								alt=""
								width={choice.thumbWidth}
								height={choice.thumbHeight}
								loading="lazy"
								decoding="async"
							/>
						</button>
					{:else}
						<img
							class="draws-pick"
							src={choice.thumb}
							alt={choice.alt}
							width={choice.thumbWidth}
							height={choice.thumbHeight}
							loading="lazy"
							decoding="async"
						/>
					{/if}
					<span class="draws-choice-name">{choice.name}</span>
				</div>
			{/each}
		</div>
	</div>

	<!-- The definition's four clauses, each shown at work in this one session. -->
	<ul class="draws-clauses" data-in>
		{#each clauses as clause (clause.word)}
			<li class="draws-clause">
				<p class="label text-(--muted)">{clause.word}</p>
				<p class="draws-clause-text">{clause.clause}</p>
				<p class="draws-clause-shown">
					{#each pieces(clause.shown) as piece, index (index)}
						{#if piece.mono}<code>{piece.text}</code>{:else}{piece.text}{/if}
					{/each}
				</p>
			</li>
		{/each}
	</ul>
</section>
