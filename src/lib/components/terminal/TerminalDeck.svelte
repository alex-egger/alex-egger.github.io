<script lang="ts">
	import type { Session } from '#lib/sessions.js';
	import { clock } from '#lib/terminal/format.js';
	import type { ReplayState } from '#lib/terminal/replay.js';
	import type { PressedKey } from '#lib/terminal/types.js';

	// The deck under the screen: the sessions on their tabs, and the controls for the replay. It
	// draws what it is told and calls back; the replay itself is the terminal's business.
	type Props = {
		sessions: Session[];
		current: number;
		status: ReplayState;
		position: number;
		duration: number;
		speed: number;
		pressed: PressedKey[];
		live: boolean;
		failed: boolean;
		onpick: (index: number) => void;
		ontoggle: () => void;
		onscrub: (event: Event) => void;
		oncycle: () => void;
	};

	let {
		sessions,
		current,
		status,
		position,
		duration,
		speed,
		pressed,
		live,
		failed,
		onpick,
		ontoggle,
		onscrub,
		oncycle
	}: Props = $props();
</script>

<div class="controls label">
	<div class="tabs" role="tablist" aria-label="Sessions">
		{#each sessions as candidate, index (candidate.id)}
			<button
				class="tab"
				role="tab"
				aria-selected={index === current}
				onclick={() => onpick(index)}
			>
				<span class="tab-num" aria-hidden="true">{index + 1}</span>{candidate.title}
			</button>
		{/each}
	</div>
	<div class="deck">
		<span class="keys" aria-hidden="true">
			{#each pressed as item (item.id)}
				<kbd>{item.key}</kbd>
			{/each}
		</span>
		<button
			class="play"
			onclick={ontoggle}
			aria-label={status === 'playing' ? 'Pause' : 'Play'}
			disabled={failed}
		>
			<span aria-hidden="true">{status === 'playing' ? '❚❚' : '▶'}</span>
		</button>
		<input
			class="scrub"
			type="range"
			min="0"
			max={Math.max(duration, 0.01)}
			step="0.01"
			value={position}
			oninput={onscrub}
			aria-label="Where the replay is"
			disabled={failed || !live}
		/>
		<span class="time tabular-nums">{clock(position)} / {clock(duration)}</span>
		<button class="speed" onclick={oncycle} aria-label="Playback speed, {speed} times">
			{speed}×
		</button>
	</div>
</div>
