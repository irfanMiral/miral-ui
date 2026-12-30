<script lang="ts" generics="T extends { id: string }">
	import { ArrowDownIcon, ArrowUpIcon } from '@lucide/svelte';
	import ActionMenu from '../controls/ActionMenu.svelte';
	import Checkbox from '../controls/Checkbox.svelte';
	import DragGhost from '../controls/DragGhost.svelte';
	import { ItemDrag } from '../controls/item-drag.svelte';
	import type { ColumnWidths } from './column-widths.svelte';
	import type { Sort } from './sort-rows';
	import type { Column, ColumnTools } from './types';

	interface Props {
		label: string;
		/** The start of the ids of the header cells, which name the fields under them. */
		heads: string;
		columns: Column<T>[];
		/** How many of the columns stay in view at the start. */
		pinned: number;
		/** Cells before the first column, like the tick box. */
		leading: number;
		widths: ColumnWidths;
		/** The room the scrollbar of the rows takes, in pixels. */
		gutter: number;
		/** The rows have a handle to drag them by, and the head an empty cell above it. */
		handle: boolean;
		tick?: { label: string; checked: boolean | 'indeterminate'; onchange: (on: boolean) => void };
		sort?: Sort[];
		onsort?: (id: string, add: boolean) => void;
		/** The tooltip of a sortable header. */
		sortHint?: string;
		tools?: ColumnTools;
		/** What scrolls sideways when a column is dragged to the edge. */
		scroller?: HTMLElement;
	}
	const {
		label,
		heads,
		columns,
		pinned,
		leading,
		widths,
		gutter,
		handle,
		tick,
		sort = [],
		onsort,
		sortHint,
		tools,
		scroller
	}: Props = $props();

	let row = $state<HTMLElement>();
	let menu = $state<ActionMenu>();

	interface Target {
		over: string;
		side: 'before' | 'after';
	}
	const drag = new ItemDrag<Target>({
		axis: 'x',
		enabled: () => !!tools,
		items: '[data-column]',
		idOf: (cell) => cell.dataset.column ?? '',
		scroller: () => scroller,
		target: (id, { id: over, side }) =>
			over === id || side === 'into' ? undefined : { over, side },
		drop: ({ over, side }, id) => tools?.move(id, over, side)
	});
	$effect(() => drag.stop);
</script>

{#snippet head(col: Column<T>)}
	{const rank = $derived(sort.findIndex(({ id }) => id === col.id))}
	{const dir = $derived(sort[rank]?.dir)}
	<div
		role="columnheader"
		id="{heads}{col.id}"
		tabindex="-1"
		class={['miral-colhead', col.align === 'end' && 'text-end']}
		aria-sort={rank === 0 ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
		data-column={col.id}
		data-movable={tools ? '' : undefined}
		data-dragged={drag.id === col.id || undefined}
		data-drop={drag.over?.id === col.id ? drag.over.side : undefined}
		onpointerdown={(event) => drag.press(event, col.id, row)}
		oncontextmenu={(event) => tools && menu?.open(event, tools.actions(col.id))}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="miral-colhandle"
			data-active={widths.dragging === col.id ? '' : undefined}
			onpointerdown={(event) => {
				event.stopPropagation();
				widths.start(event, col.id);
			}}
			ondblclick={() => widths.reset(col.id)}
		></div>
		{#if col.sort && onsort}
			<button
				type="button"
				class={[
					'inline-flex max-w-full items-center gap-1 rounded border-0 bg-transparent p-0 hover:text-foreground',
					dir ? 'text-foreground' : 'text-inherit'
				]}
				title={sortHint}
				onclick={(event) => onsort(col.id, event.shiftKey)}
			>
				<span class="truncate">{col.header}</span>
				{#if dir === 'asc'}
					<ArrowUpIcon class="size-3 shrink-0" aria-hidden="true" />
				{:else if dir}
					<ArrowDownIcon class="size-3 shrink-0" aria-hidden="true" />
				{/if}
				{#if dir && sort.length > 1}
					<span class="miral-rank" data-rank={rank + 1}></span>
				{/if}
			</button>
		{:else}
			{col.header}
		{/if}
	</div>
{/snippet}

{#snippet start()}
	{#if handle}<div role="columnheader" data-handle></div>{/if}
	{#if tick}
		<div role="columnheader" class="flex items-center">
			<Checkbox aria-label={tick.label} checked={tick.checked} onCheckedChange={tick.onchange} />
		</div>
	{/if}
{/snippet}

<div role="row" class="miral-headrow" bind:this={row} style:--miral-gutter="{gutter}px">
	{#if pinned > 0}
		<div class="miral-pinned" role="presentation" style:grid-column="span {leading + pinned}">
			{@render start()}
			{#each columns.slice(0, pinned) as col (col.id)}{@render head(col)}{/each}
		</div>
	{:else}
		{@render start()}
	{/if}
	{#each columns.slice(pinned) as col (col.id)}{@render head(col)}{/each}
</div>

{#if drag.id}
	<DragGhost at={drag.pointer} refused={!drag.target}>
		{columns.find((col) => col.id === drag.id)?.header}
	</DragGhost>
{/if}
{#if tools}<ActionMenu bind:this={menu} {label} />{/if}
