<script lang="ts">
	// A table of measurements, in the columns the repository measured them in. The first column is
	// the row's name and stays put while the figures scroll past it on a narrow window, so a row
	// never loses the thing it is about. Every cell is a number or a command: nothing here is
	// decoration, and nothing in it is drawn by the stylesheet.
	export type Column = { label: string; numeric?: boolean; mono?: boolean };
	export type MeasureRow = { head: string; cells: string[] };

	let {
		caption,
		columns,
		rows,
		note
	}: {
		caption: string;
		columns: Column[];
		rows: MeasureRow[];
		note?: string;
	} = $props();

	// The columns that hold a figure or a command, which are the ones after the row's name.
	const body = $derived(columns.slice(1));
	/*
	 * The caption stands outside the block that scrolls. A caption inside the table is laid out at
	 * the table's width, so on a narrow window its first line runs off the edge of the page, and
	 * the table is named by it instead so that nothing is said twice.
	 */
	const captionId = $props.id();
</script>

<figure class="measure">
	<p class="measure-caption" id={captionId}>{caption}</p>
	<!--
		The block scrolls sideways where the window is narrower than the table, so it has to be
		reachable from the keyboard: a scrollable region that cannot be focused is one a keyboard
		cannot read.
	-->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="measure-scroll" tabindex="0">
		<table aria-labelledby={captionId}>
			<thead>
				<tr>
					<th scope="col">{columns[0].label}</th>
					{#each body as column (column.label)}
						<th scope="col" class:numeric={column.numeric}>{column.label}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.head)}
					<tr>
						<th scope="row">{row.head}</th>
						{#each row.cells as cell, i (i)}
							<td class:numeric={body[i]?.numeric} class:mono={body[i]?.mono}>{cell}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if note}
		<figcaption>{note}</figcaption>
	{/if}
</figure>
