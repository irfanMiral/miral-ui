<script lang="ts" generics="T extends { id: string }">
	import { tick, type Snippet } from 'svelte';
	import { GripVerticalIcon } from '@lucide/svelte';
	import Checkbox from '../controls/Checkbox.svelte';

	import type {
		Column,
		ColumnTools,
		RowAction,
		RowBlock,
		RowGroup,
		RowGrouping,
		RowState
	} from './types';
	import type { LookupOption } from '../controls/lookup-types';
	import { fitColumns } from './fit-columns';
	import { CellEditing } from './cell-editing.svelte';
	import type { CellStep } from './cell-steps';
	import RowButtons from './RowButtons.svelte';
	import CardTools from './CardTools.svelte';
	import DataCells from './DataCells.svelte';
	import GroupLine from './GroupLine.svelte';
	import RowNews from './RowNews.svelte';
	import RowStatus from './RowStatus.svelte';
	import DragGhost from '../controls/DragGhost.svelte';
	import { ItemDrag } from '../controls/item-drag.svelte';
	import { ColumnWidths } from './column-widths.svelte';
	import type { Sort } from './sort-rows';
	import TableHead from './TableHead.svelte';
	import { getShell } from '../kernel/shell-state.svelte';
	import { RowTools } from '../controls/row-tools.svelte';

	interface Props {
		rows: T[];
		/** The same rows in groups, each under a line that folds it, and rows without one. */
		groups?: RowBlock<T>[];
		onfold?: (group: string) => void;
		groupLine?: RowGrouping<T>['line'];
		/** What the app has to say about a row. */
		rowState?: (row: T) => RowState | undefined;
		columns: Column<T>[];
		/** The row whose detail pane is open. */
		selected?: string | null;
		onselect?: (row: T) => void;
		/** Double click or Ctrl/Cmd+click/Enter: the stronger "open", like a tab. */
		onopen?: (row: T) => void;
		/** Right click, or the menu key, on a row. */
		oncontext?: (row: T, event: MouseEvent) => void;
		/** The buttons at the end of a row, asked for when the row is pointed at. A card always has them. */
		actions?: (row: T) => RowAction[];
		/** Names the menu of a card with several of them. */
		actionsLabel?: string;
		onaction?: (action: RowAction) => void;
		/** A row was pointed at: a good moment to prepare its page. */
		onpoint?: (row: T) => void;
		label: string;
		empty?: Snippet;
		/** Adds a checkbox column. Space ticks a row, Shift+arrows extend the range, Enter still opens. */
		selectable?: boolean;
		/** The ticked row ids. */
		checked?: Set<string>;
		/** Names for the tick boxes, for screen readers and agents. */
		checkLabels?: { all: string; row: (row: T) => string };
		/** The columns the rows are sorted by, the most important one first. */
		sort?: Sort[];
		/** A sortable header was pressed. With Shift it joins the columns already sorted by. */
		onsort?: (id: string, add: boolean) => void;
		sortHint?: string;
		/** How many of the columns stay in view at the start while the rest scrolls sideways. */
		pinned?: number;
		/** Lets people move and pin columns, from the header itself and its right click menu. */
		columnTools?: ColumnTools;
		/** Lets people move a row: by its handle, or with Alt and the arrow keys. `index` is its new
		 *  place among these rows. */
		onmove?: (id: string, index: number) => void;
		/** Rows cannot move right now, like while they are sorted. Their handles keep their room. */
		still?: boolean;
		/** What a row is called while it is dragged. */
		rowName?: (row: T) => string;
		/** A cell got a new text. Says no to one that cannot be kept, and the field stays open. */
		onedit?: (row: T, column: Column<T>, text: string, option?: LookupOption) => boolean;
		editHint?: string;
	}

	let {
		rows,
		groups,
		onfold,
		groupLine,
		rowState,
		columns,
		selected = null,
		onselect,
		onopen,
		oncontext,
		actions,
		actionsLabel,
		onaction,
		onpoint,
		label,
		empty,
		selectable = false,
		checked = $bindable(new Set<string>()),
		checkLabels,
		sort,
		onsort,
		sortHint,
		pinned = 0,
		columnTools,
		onmove,
		still = false,
		rowName,
		onedit,
		editHint
	}: Props = $props();

	const shell = getShell();
	let bodyInner = $state(0);
	const uid = $props.id();
	const heads = `${uid}-head-`;
	// On a phone rows with fields are cards. Where a row has a page of its own, a tap opens that one, so
	// fields that wait for a press are left to it.
	const cards = $derived(
		!!shell?.mobile && !!onedit && columns.some(({ edit }) => edit && (edit.open || !onselect))
	);
	// Only the columns that matter stay there; the rest open in the row's own page.
	const mattering = $derived(
		shell?.mobile ? columns.filter((c) => !c.secondary || (cards && c.edit)) : columns
	);
	// A phone shows every row as a card, so the list never scrolls sideways.
	const stacked = $derived(!!shell?.mobile);
	const REM = 16;
	const shown = $derived(
		!stacked && bodyInner
			? fitColumns(
					mattering,
					bodyInner / REM - (onmove ? 1.25 : 0) - (selectable ? 2 : 0) - (rowState ? 1.5 : 0),
					!!shell?.mobile
				)
			: mattering
	);
	const pinnedCount = $derived(shell?.mobile ? 0 : Math.min(pinned, shown.length));
	// What stands under each other: rows, and the lines of their groups.
	type Line =
		| { key: string; row: T; group?: undefined; level?: 1 | 2 }
		| { key: string; row?: undefined; group: RowGroup<T>; level?: undefined };
	const asLine = (row: T, level?: 1 | 2): Line => ({ key: row.id, row, level });
	const lines = $derived<Line[]>(
		groups?.flatMap((group) =>
			group.id === null
				? group.rows.map((row) => asLine(row, 1))
				: [
						{ key: `group:${group.id}`, group },
						...(group.open ? group.rows.map((row) => asLine(row, 2)) : [])
					]
		) ?? rows.map((row) => asLine(row))
	);

	const leading = $derived((onmove ? 1 : 0) + (selectable ? 1 : 0));
	const widths = $derived(new ColumnWidths(`miral-colw:${label}`));
	const template = $derived(
		[
			...(onmove ? ['1.25rem'] : []),
			...(selectable ? ['2rem'] : []),
			...shown.map((column) => widths.track(column)),
			...(rowState ? ['1.5rem'] : [])
		].join(' ')
	);

	// The rows scroll both ways and the head follows them sideways, so the up-down scrollbar starts
	// under the head.
	let head = $state<HTMLElement>();
	let scroller = $state<HTMLElement>();
	let scrolledBy = $state(0);
	function follow(from?: HTMLElement, to?: HTMLElement) {
		if (!from || !to) return;
		to.scrollLeft = from.scrollLeft;
		scrolledBy = from.scrollLeft;
	}
	/** Keeps the row's buttons at the end of what is in view. */
	function atViewEnd(tools: HTMLElement) {
		if (!scroller) return;
		const beyond = scroller.scrollWidth - scroller.clientWidth - Math.abs(scrolledBy);
		tools.style.insetInlineEnd = `${Math.max(0, beyond)}px`;
	}

	// One tab stop for the whole grid, arrows move between rows, Enter opens the detail pane.
	let focused = $state(0);
	let anchor = $state(0);
	const tabStop = $derived(Math.min(focused, lines.length - 1));
	let body: HTMLElement | undefined = $state();
	// The rows' own scrollbar takes room the head does not have.
	let bodyOuter = $state(0);
	const gutter = $derived(Math.max(0, bodyOuter - bodyInner));

	const allChecked = $derived(rows.length > 0 && rows.every((r) => checked.has(r.id)));
	const someChecked = $derived(!allChecked && rows.some((r) => checked.has(r.id)));

	function toggle(id: string, on = !checked.has(id)) {
		checked = new Set(on ? [...checked, id] : [...checked].filter((one) => one !== id));
	}
	function toggleAll(on: boolean) {
		checked = on ? new Set(rows.map((r) => r.id)) : new Set();
	}
	function range(from: number, to: number) {
		const span = lines.slice(Math.min(from, to), Math.max(from, to) + 1);
		checked = new Set([...checked, ...span.flatMap(({ row }) => row?.id ?? [])]);
	}
	const focusRow = (index: number) => {
		focused = index;
		(body?.children[index] as HTMLElement | undefined)?.focus();
	};

	// The rows' events are handled once, on the box around them, so a row costs no listeners.
	function rowIndex(target: Element) {
		const row = target.closest('.miral-row, .miral-group');
		return row && body ? Array.prototype.indexOf.call(body.children, row) : -1;
	}
	const indexOf = (event: Event) => rowIndex(event.target as Element);
	const rowOf = (event: Event): T | undefined => lines[indexOf(event)]?.row;
	const tickOf = (event: Event) => (event.target as Element).closest('[data-tick]');
	const isTool = (event: Event) => !!(event.target as Element).closest('[data-tools]');

	const tools = new RowTools(rowIndex);

	const drag = new ItemDrag<number>({
		enabled: () => !!onmove && !still,
		touch: true,
		items: '.miral-row',
		idOf: (row) => lines[rowIndex(row)]?.key ?? '',
		scroller: () => scroller,
		target: (id, { id: over, side }) => {
			const from = rows.findIndex((row) => row.id === id);
			const to = rows.findIndex((row) => row.id === over) + (side === 'after' ? 1 : 0);
			const index = to > from ? to - 1 : to;
			return index === from ? undefined : index;
		},
		drop: (index, id) => onmove?.(id, index)
	});
	$effect(() => drag.stop);

	function onpointerdown(event: PointerEvent) {
		const row = rowOf(event);
		if (row && (event.target as Element).closest('[data-handle]')) drag.press(event, row.id, body);
	}

	async function step(index: number, by: number) {
		const to = index + by;
		if (!onmove || still || to < 0 || to >= rows.length) return;
		onmove(rows[index].id, to);
		await tick();
		focusRow(to);
	}
	const editable = $derived(!!onedit && (!shell?.mobile || cards));
	const editing = new CellEditing<T>({
		rows: () => lines.flatMap(({ row }) => row ?? []),
		columns: () => (editable ? shown : []),
		open: () => cards
	});
	function edited(
		row: T,
		column: Column<T>,
		text?: string,
		step?: CellStep,
		option?: LookupOption
	) {
		// Asked before the edit, which can move the row when the list is sorted.
		const next = step && editing.after(step);
		if (text !== undefined && !onedit?.(row, column, text, option)) return false;
		// A box that was ticked keeps the keyboard.
		if (column.edit?.kind === 'yes' && text !== undefined) return true;
		editing.at = next;
		if (!next && step !== undefined)
			void tick().then(() => focusRow(lines.findIndex(({ key }) => key === row.id)));
		return true;
	}

	function onpointerover(event: PointerEvent) {
		tools.events.onpointerover(event);
		const row = onpoint && rowOf(event);
		if (row) onpoint(row);
	}

	function onclick(event: MouseEvent) {
		const { row, group } = lines[indexOf(event)] ?? {};
		// What an app puts on the line of a group has its own presses.
		if (group && !(event.target as Element).closest('a, button, input, select, textarea, label'))
			onfold?.(group.id);
		if (!row || isTool(event) || (event.target as Element).closest('[data-handle]')) return;
		const cell = (event.target as Element).closest<HTMLElement>('[data-edit]');
		if (cell && !event.ctrlKey && !event.metaKey) {
			const { edit, kind } = cell.dataset;
			// The cell around a box ticks it too.
			if (kind === 'yes')
				return void (event.target === cell && cell.querySelector('input')?.click());
			const { at } = editing;
			if (at?.row !== row.id || at.column !== edit) editing.start(row, edit, true);
			return;
		}
		const tick = tickOf(event);
		// A press on the box itself has ticked it already.
		if (tick) {
			if (event.target === tick) toggle(row.id);
		} else (event.ctrlKey || event.metaKey ? onopen : onselect)?.(row);
	}

	/** The keys of a group's line, and Left on a row, which goes up to its group. */
	function groupKeys(event: KeyboardEvent, index: number): boolean {
		const rtl = getComputedStyle(event.currentTarget as Element).direction === 'rtl';
		const inward = event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
		const outward = event.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
		const { group } = lines[index];
		if (!group) {
			const inside = lines[index].level === 2;
			if (outward && inside) focusRow(lines.findLastIndex((line, i) => i < index && !!line.group));
			return outward && inside;
		}
		const press = event.key === 'Enter' || event.key === ' ';
		if (press || (group.open ? outward : inward)) onfold?.(group.id);
		return press || inward || outward;
	}

	function onkeydown(event: KeyboardEvent) {
		const index = indexOf(event);
		if (index < 0 || event.target !== body?.children[index]) return;
		if (groupKeys(event, index)) return event.preventDefault();
		const { row } = lines[index];
		if (onmove && event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
			event.preventDefault();
			event.stopPropagation();
			void step(index, event.key === 'ArrowUp' ? -1 : 1);
			return;
		}
		const targets: Record<string, number> = {
			ArrowDown: Math.min(lines.length - 1, index + 1),
			ArrowUp: Math.max(0, index - 1),
			Home: 0,
			End: lines.length - 1
		};
		if (event.key === 'F2') {
			if (row && editing.start(row)) event.preventDefault();
			return;
		}
		if (row && selectable && event.key === ' ') {
			event.preventDefault();
			toggle(row.id);
			anchor = index;
			return;
		}
		if (row && event.key === 'Tab' && !event.shiftKey) {
			if (editing.enter(row)) event.preventDefault();
			return;
		}
		if (row && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			if (!onselect && event.key === 'Enter' && editing.start(row)) return;
			// Ctrl/Cmd+Enter opens in a tab when the list has a pane beside it.
			(event.ctrlKey || event.metaKey ? onopen : onselect)?.(row);
			return;
		}
		if (selectable && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
			event.preventDefault();
			toggleAll(true);
			return;
		}
		const next = targets[event.key];
		if (next === undefined) return;
		event.preventDefault();
		if (selectable && event.shiftKey) {
			if (row && !checked.has(row.id) && anchor === index) toggle(row.id, true);
			range(anchor, next);
		} else anchor = next;
		focusRow(next);
	}
</script>

{#snippet start(row: T, index: number, ticked: boolean)}
	{#if onmove}
		<!-- For the pointer. The keyboard moves the row itself. -->
		<div role="gridcell" data-handle={still ? 'still' : ''}>
			{#if !still && !drag.id && tools.shows(index)}
				<GripVerticalIcon class="size-4" aria-hidden="true" />
			{/if}
		</div>
	{/if}
	{#if selectable}
		<div role="gridcell" data-tick>
			<Checkbox
				aria-label={checkLabels?.row(row) ?? row.id}
				checked={ticked}
				onCheckedChange={(on) => toggle(row.id, on)}
				tabindex={-1}
			/>
		</div>
	{/if}
{/snippet}

{#snippet cells(row: T, columns: Column<T>[])}
	<DataCells
		{row}
		{columns}
		editing={editable ? editing : undefined}
		done={edited}
		hint={editHint}
		{heads}
	/>
{/snippet}

<div
	role={groups ? 'treegrid' : 'grid'}
	aria-label={label}
	aria-rowcount={lines.length + 1}
	aria-multiselectable={selectable || undefined}
	class="miral-datagrid flex min-h-0 flex-1 flex-col text-sm"
	data-grouped={groups ? '' : undefined}
	data-cards={stacked ? '' : undefined}
	data-mixed={groups?.some(({ id }) => id === null) ? '' : undefined}
	style:--miral-cols={template}
	data-scrolled={scrolledBy !== 0 || undefined}
>
	<div
		bind:this={head}
		class="shrink-0 overflow-hidden"
		role="presentation"
		onscroll={() => follow(head, scroller)}
	>
		<TableHead
			{label}
			{heads}
			columns={shown}
			pinned={pinnedCount}
			{leading}
			{widths}
			{gutter}
			handle={!!onmove}
			tick={selectable
				? {
						label: checkLabels?.all ?? 'Select all',
						checked: allChecked ? true : someChecked ? 'indeterminate' : false,
						onchange: toggleAll
					}
				: undefined}
			{sort}
			{onsort}
			{sortHint}
			tools={shell?.mobile ? undefined : columnTools}
			{scroller}
		/>
	</div>
	<div
		bind:this={scroller}
		bind:offsetWidth={bodyOuter}
		bind:clientWidth={bodyInner}
		class="miral-datagrid-body min-h-0 flex-1 overflow-auto"
		role="presentation"
		onscroll={() => follow(scroller, head)}
	>
		<div
			bind:this={body}
			class="min-w-min"
			role="presentation"
			data-opens={onselect ? '' : undefined}
			data-dragging={drag.id ? '' : undefined}
			{onclick}
			{onkeydown}
			{onpointerdown}
			{...tools.events}
			{onpointerover}
			ondblclick={(event) => {
				const row = rowOf(event);
				const cell = (event.target as Element).closest('[data-edit]');
				if (row && !cell && !tickOf(event) && !isTool(event)) onopen?.(row);
			}}
			oncontextmenu={(event) => {
				const row = rowOf(event);
				if (row) oncontext?.(row, event);
			}}
			onfocusin={(event) => {
				tools.events.onfocusin(event);
				const index = indexOf(event);
				if (index >= 0) focused = index;
			}}
		>
			{#each lines as { key, row, group, level }, index (key)}
				{#if group}
					<GroupLine {group} stop={index === tabStop} line={groupLine} />
				{:else if row}
					{const ticked = $derived(selectable && checked.has(row.id))}
					{const open = $derived(selected === row.id)}
					{const told = $derived(rowState?.(row))}
					<div
						role="row"
						class="miral-row"
						aria-level={level}
						tabindex={index === tabStop ? 0 : -1}
						aria-selected={selectable ? ticked : open}
						aria-busy={told?.status?.kind === 'busy' || undefined}
						data-tone={told?.tone}
						data-told={told?.status?.kind}
						data-open={open ? '' : undefined}
						data-selected={ticked || open ? '' : undefined}
						data-dragged={drag.id === row.id || undefined}
						data-drop={drag.over?.id === row.id ? drag.over.side : undefined}
					>
						{#if pinnedCount > 0}
							<div
								class="miral-pinned"
								role="presentation"
								style:grid-column="span {leading + pinnedCount}"
							>
								{@render start(row, index, ticked)}
								{@render cells(row, shown.slice(0, pinnedCount))}
							</div>
						{:else}
							{@render start(row, index, ticked)}
						{/if}
						{@render cells(row, shown.slice(pinnedCount))}
						{#if told?.status}<RowStatus {...told.status} />{/if}
						{#if actions && shell?.mobile}
							<CardTools
								actions={actions(row)}
								label={actionsLabel}
								onaction={(one) => onaction?.(one)}
							/>
						{:else if actions && !drag.id && editing.at?.row !== row.id && tools.shows(index)}
							<div role="gridcell" class="miral-rowtools" data-tools {@attach atViewEnd}>
								<RowButtons
									actions={actions(row)}
									label={actionsLabel}
									onaction={(one) => onaction?.(one)}
								/>
							</div>
						{/if}
					</div>
				{/if}
			{:else}
				{@render empty?.()}
			{/each}
		</div>
	</div>
</div>

{#if rowState}<RowNews {rows} state={rowState} name={rowName} />{/if}
{#if drag.id}
	{const row = $derived(rows.find((one) => one.id === drag.id))}
	<DragGhost at={drag.pointer} refused={drag.target === undefined}>
		{row && (rowName?.(row) ?? row.id)}
	</DragGhost>
{/if}
