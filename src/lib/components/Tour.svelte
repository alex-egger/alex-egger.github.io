<script lang="ts">
	import Terminal from '#lib/components/Terminal.svelte';

	// Three chapters from the terminal, each with a screen: a swarm on the scripted stand-in, the
	// tab line, and a live session with no key. The captions say which is which.
// They are not numbered: the claims above them already count one, two, three.
</script>

<div class="tour">
	<article class="chapter" data-in>
		<h3 class="row-label label"><span class="mr-3 inline-block size-1.5 bg-accent align-[0.125em]" aria-hidden="true"></span>A swarm</h3>
		<div class="prose">
			<p>
				Three layers to read, so the agent sends one research subagent per layer. Each reads its own
				layer in its own git worktree and writes nothing, and what the three bring back is merged
				into one table. Sending them is a tool call like every other, so it waits above the input
				box until I answer it.
			</p>
		</div>
		<Terminal
			src="/media/refinery-swarm.mp4"
			poster="/media/refinery-swarm.webp"
			alt="refinery’s terminal UI during a fan-out: the agent’s call to start three research subagents waits above the input box for an answer, then a live table lists the three, one per layer of the crate, each running in its own git worktree."
			caption="A fan-out · three research subagents"
			note="a scripted stand-in model, not a live session"
		/>
	</article>

	<article class="chapter" data-in>
		<h3 class="row-label label"><span class="mr-3 inline-block size-1.5 bg-accent align-[0.125em]" aria-hidden="true"></span>Tabs</h3>
		<div class="prose">
			<p>
				Sessions sit side by side as tabs, named after the first prompt typed into them and switched
				the way vim switches buffers: <code>gt</code>, <code>gT</code>, <code>2gt</code>. The line
				on Ember’s rule says what is happening in the ones I am not looking at. Below, three moments
				of it: a turn running in the third tab, the second while the third keeps drawing, and the
				third once it has finished.
			</p>
		</div>
		<Terminal
			still
			src="/media/refinery-tabs.webp"
			width={1020}
			height={288}
			alt="The tab line at the top of refinery’s window, three times, one under the other. First: three tabs named after their first prompts, the third active with an arrow for its running turn. Second: the second tab active, the third still marked with its arrow. Third: the third tab marked plus one, for the turn that finished there."
			caption="The tab line, three moments"
			note="a scripted stand-in model, not a live session"
		/>
	</article>

	<article class="chapter" data-in>
		<h3 class="row-label label"><span class="mr-3 inline-block size-1.5 bg-accent align-[0.125em]" aria-hidden="true"></span>No key</h3>
		<div class="prose">
			<p>
				With no API key anywhere, refinery runs on a model on this machine: Liquid’s
				LFM2.5-1.2B-Instruct, served through mistral.rs. It is a small model and slow to think, and
				it works through the same tools as any other. Asked for a picture, it called
				<code>image_gen</code>, the call asked before anything ran, and SD-Turbo drew it on the CPU
				in twelve seconds. Nothing left the machine.
			</p>
		</div>
		<Terminal
			src="/media/refinery-nokey.mp4"
			poster="/media/refinery-nokey.webp"
			alt="refinery’s terminal UI with no API key: a prompt asks for a lighthouse at dusk, the model on the machine calls image_gen and the call waits for an answer, the screen then says it is drawing with SD-Turbo on this machine, and the model answers with the path of the picture."
			caption="No key · a live session"
			note="the model’s pauses played at 4× and 6×"
		/>
		<figure class="aside" data-in>
			<img
				src="/media/refinery-lighthouse.webp"
				width="512"
				height="512"
				alt="A lighthouse with its lamp lit, painted in soft brush strokes against a dusk sky of grey, pink and orange cloud."
				loading="lazy"
				decoding="async"
			/>
			<figcaption class="prose">
				<p>
					The picture from that take, as it came out:
					<code>images/a-lighthouse-at-dusk.png</code>, 512 pixels square. The caption was the model’s
					own.
				</p>
			</figcaption>
		</figure>
	</article>
</div>
