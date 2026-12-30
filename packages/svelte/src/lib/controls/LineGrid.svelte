<script lang="ts" module>
	import type { LookupOption, LookupSource } from './lookup-types';
	import type { ChoiceGroup } from './MultiSelect.svelte';
	import type { Option } from './Select.svelte';

	export interface LineColumn {
		key: string;
		label: string;
		/** The head shows no word (a column of icons); the label stays for readers of the screen. */
		hideLabel?: boolean;
		/** The least room, like `6rem`, or a share of what is left, like `2fr` or `minmax(10rem, 2fr)`.
		 *  A column with a least width grows to show its words when the grid has room. */
		width: string;
		/** The browser's own fields: `date` holds `2026-01-31`, `time` `09:30`, `datetime` both with a `T`
		 *  between them. */
		kind?:
			| 'text'
			| 'number'
			| 'select'
			| 'many'
			| 'lookup'
			| 'switch'
			| 'note'
			| 'date'
			| 'time'
			| 'datetime'
			| 'output'
			| 'action';
		/** Below 900px of grid width the cell stands under the first column's cell, with its label, so the
		 *  grid needs no sideways scroll. `'phone'` folds later, below 36rem of grid width. The first column
		 *  never folds. */
		fold?: boolean | 'phone';
		/** An `action` is a text button showing `value(row)`; a press runs `onpress(row)`. */
		onpress?: (row: never) => void;
		/** For an `action` that opens the detail of its row: whether it is open now. It then carries
		 *  `aria-expanded` and `aria-controls`. */
		expanded?: (row: never) => boolean | undefined;
		/** A `note` is a small icon button in the row that opens a field for a line of words; the icon
		 *  is filled when there is a note. */
		/** An `output` stands at the end of its cell, like the number it usually is, unless it is a
		 *  text at the `start`. */
		align?: 'start';
		/** What an `output` shows: a line total, a cost. */
		value?: (row: never) => string;
		/** A cell somebody else decides: the text it shows instead of its field, or nothing for the field. */
		fixed?: (row: never) => string | undefined;
		/** Adds an empty choice to a `select`. */
		clearLabel?: string;
		/** The cell is drawn in the quiet tone of a word that says nothing is there (a dash, "None"). */
		quiet?: (row: never) => boolean;
		/** Quiet text after the chosen `lookup` value, like the number of a product whose name is shown. */
		tail?: (row: never) => string | undefined;
		/** The choices of a `select`; a function gives each row its own. */
		items?: Option[] | ((row: never) => Option[]);
		/** The choices of a `many`, whose cell holds a list of values. A row without any stays empty. */
		groups?: (row: never) => ChoiceGroup[];
		/** Where a `lookup` finds its choices; a function gives each row its own, or none (no cell). */
		source?: LookupSource | ((row: never) => LookupSource | undefined);
		/** A `lookup` whose cell holds the text itself: typed words stay when nothing is chosen, and a
		 *  choice puts its label there. */
		free?: boolean;
		/** Runs after a choice was made in a `select` or `lookup`, to fill in other cells. In a `free`
		 *  cell it runs without an option while words are typed. */
		onpick?: (row: never, option?: LookupOption) => void;
		placeholder?: string;
		maxlength?: number;
	}

	/** What a row holds, without the bookkeeping keys that start with `__`. */
	export const snapshot = (row: object) =>
		JSON.stringify(Object.entries(row).filter(([key]) => !key.startsWith('__')));
</script>

<script lang="ts" generics="R extends object">
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import type { Snippet } from 'svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import type { RowAction } from './row-action';
	import {
		ArrowDownIcon,
		EllipsisVerticalIcon,
		ArrowUpIcon,
		CopyIcon,
		Trash2Icon
	} from '@lucide/svelte';
	import IconButton from '../components/IconButton.svelte';
	import { asText } from '../utils/as-text';
	import { RowTools } from './row-tools.svelte';
	import Switch from './Switch.svelte';
	import Popover from './Popover.svelte';
	import { MessageSquareTextIcon, MessageSquareIcon } from '@lucide/svelte';
	import Input from './Input.svelte';
	import Lookup from './Lookup.svelte';
	import MultiSelect from './MultiSelect.svelte';
	import Select from './Select.svelte';

	interface Props {
		label: string;
		columns: LineColumn[];
		/** Rows carry `__base`, their `snapshot` when loaded; a row without it is new. */
		rows: R[];
		addLabel: string;
		removeLabel: string;
		/** Makes a blank row; the grid adds it on the button, or on Enter in the last row. */
		blank: () => R;
		onremove?: (row: R, index: number) => void;
		/** Fewest and most rows: the buttons stop there. The same number for both fixes the rows. */
		min?: number;
		max?: number;
		/** Shows the rows without letting anyone change them. */
		readOnly?: boolean;
		/** Gives each row a copy button. A copy has no id, so it saves as a new row. */
		duplicateLabel?: string;
		/** Gives each row up and down buttons; Alt+Up and Alt+Down do the same from a cell. */
		moveLabels?: { up: string; down: string };
		/** Gives each row one "..." menu at the end. Move, copy and remove go into it, so a row ends with
		 *  one button. An action with a `confirm` asks first, in the same dialog as elsewhere. */
		actions?: (row: R) => RowAction[];
		/** Asks this before a row is removed from the menu; no question when it returns nothing. */
		removeConfirm?: (row: R) => string | undefined;
		/** The name of that menu. */
		actionsLabel?: string;
		/** The word of the "no" answer of a question asked before an action. */
		cancelLabel?: string;
		/** An area under a row, full width, for the rows named in `open`. */
		detail?: Snippet<[R]>;
		/** The key of a row for `open`; the row's number by default. */
		rowKey?: (row: R, index: number) => string;
		/** The keys of the rows whose detail is shown. */
		open?: string[];
	}

	let {
		label,
		columns,
		rows = $bindable(),
		addLabel,
		removeLabel,
		blank,
		duplicateLabel,
		moveLabels,
		actions,
		actionsLabel = '',
		removeConfirm,
		cancelLabel = 'Cancel',
		detail,
		rowKey = (_row, index) => String(index),
		open = $bindable([]),
		onremove,
		min = 0,
		max = Infinity,
		readOnly = false
	}: Props = $props();

	const NATIVE: Record<string, string> = { date: 'date', time: 'time', datetime: 'datetime-local' };
	const LEAST = 'var(--miral-line-least, 6rem)';
	const track = (width: string) =>
		width
			.replace(/^minmax\(0(px)?,/, `minmax(${LEAST},`)
			.replace(/^[\d.]+fr$/, `minmax(${LEAST}, $&)`)
			.replace(/^[\d.]+rem$/, 'minmax($&, max-content)');
	const actionCount = $derived(
		actions
			? 1
			: readOnly
				? 0
				: (min < max ? 1 : 0) + (duplicateLabel ? 1 : 0) + (moveLabels ? 2 : 0)
	);
	const end = $derived(actionCount ? `${actionCount * 1.75 + 0.5}rem` : '');
	const template = $derived(`2.25rem ${columns.map((c) => track(c.width)).join(' ')} ${end}`);
	// Folded columns leave the tracks when the grid is narrow; a container query picks the template.
	const without = (step: (fold: LineColumn['fold']) => boolean) =>
		`2.25rem ${columns
			.filter((c, at) => at === 0 || !step(c.fold))
			.map((c) => track(c.width))
			.join(' ')} ${end}`;
	const narrow = $derived(without((fold) => fold === true));
	const phone = $derived(without((fold) => !!fold));
	// Cells folded at 900px share the second line: two tracks each, the last one takes the rest.
	const foldAt = $derived(columns.flatMap((c, at) => (at > 0 && c.fold === true ? [at] : [])));
	const foldPlace = (col: number) => {
		const at = foldAt.indexOf(col);
		if (at < 0) return undefined;
		return at === foldAt.length - 1 ? `${2 + at * 2} / -1` : `${2 + at * 2} / span 2`;
	};
	const folds = (column: LineColumn, at: number) =>
		at > 0 && column.fold ? (column.fold === 'phone' ? 'phone' : 'narrow') : undefined;
	/** Move, copy and remove as entries of the row menu. */
	function menu(row: R, index: number): RowAction[] {
		const own: RowAction[] = [];
		if (!readOnly) {
			if (duplicateLabel)
				own.push({
					id: 'copy',
					label: duplicateLabel,
					icon: CopyIcon,
					run: () => duplicate(index)
				});
			if (moveLabels) {
				if (index > 0)
					own.push({
						id: 'up',
						label: moveLabels.up,
						icon: ArrowUpIcon,
						run: () => move(index, -1)
					});
				if (index < rows.length - 1)
					own.push({
						id: 'down',
						label: moveLabels.down,
						icon: ArrowDownIcon,
						run: () => move(index, 1)
					});
			}
			if (min < max && rows.length > min)
				own.push({
					id: 'remove',
					label: removeLabel,
					icon: Trash2Icon,
					danger: true,
					confirm: removeConfirm?.(row),
					run: () => {
						if (onremove) onremove(row, index);
						else rows = rows.filter((_, i) => i !== index);
					}
				});
		}
		return [...(actions?.(row) ?? []), ...own];
	}
	let asking = $state<RowAction>();
	let asked = $state(false);
	function choose(entry: RowAction | undefined) {
		if (!entry) return;
		if (!entry.confirm) return void entry.run();
		asking = entry;
		asked = true;
	}
	const uid = $props.id();
	const shown = (row: R, index: number) => open.includes(rowKey(row, index));
	const atEnd = (column: LineColumn) =>
		column.kind === 'number' || (column.kind === 'output' && column.align !== 'start');

	// A moved row counts as changed, so the order is saved with the next Save.
	function swap(index: number, to: number) {
		const next = [...rows];
		[next[index], next[to]] = [next[to], next[index]];
		for (const at of [index, to])
			if ('__base' in next[at]) next[at] = { ...next[at], __base: undefined };
		rows = next;
	}
	function move(index: number, by: -1 | 1) {
		const to = index + by;
		if (to < 0 || to >= rows.length) return;
		swap(index, to);
		queueMicrotask(() => focusCell(to, 0));
	}
	function duplicate(index: number) {
		// What names or tracks the row itself (its id, version and `__` keys) is new for the copy.
		const own = Object.entries(rows[index] as Record<string, unknown>).filter(
			([key]) => key !== 'id' && key !== 'version' && !key.startsWith('__')
		);
		const copy = { ...blank(), ...Object.fromEntries(own) } as R;
		rows = [...rows.slice(0, index + 1), copy, ...rows.slice(index + 1)];
		queueMicrotask(() => focusCell(index + 1, 0));
	}
	const cell = (row: R, key: string) => (row as Record<string, unknown>)[key];
	const choices = (column: LineColumn, row: R): Option[] =>
		typeof column.items === 'function' ? column.items(row as never) : (column.items ?? []);
	const set = (row: R, key: string, value: unknown) =>
		((row as Record<string, unknown>)[key] = value);
	// Rows that are all new, like the lines of an order being made, have nothing to compare with.
	const tracked = $derived(rows.some((row) => '__base' in row));
	const dirty = (row: R) => {
		const base = (row as { __base?: string }).__base;
		return tracked && (base === undefined || base !== snapshot(row));
	};
	let grid: HTMLDivElement | undefined = $state();
	const lines = () => [...(grid?.querySelectorAll('[data-row]') ?? [])];
	const tools = new RowTools((target) => {
		const line = target.closest('[data-row]');
		return line ? lines().indexOf(line) : -1;
	});

	// Dragging a line by its number. The lines change places under the pointer, so the order seen is
	// the order kept. Escape puts them back.
	const canDrag = $derived(!!moveLabels && !readOnly && rows.length > 1);
	let dragged = $state(-1);
	let before: R[] = [];
	function grab(event: PointerEvent, index: number) {
		if (!canDrag || event.button !== 0) return;
		event.preventDefault();
		(event.currentTarget as HTMLElement)
			.closest<HTMLElement>('[role="table"]')
			?.setPointerCapture(event.pointerId);
		before = [...rows];
		dragged = index;
	}
	function drag(event: PointerEvent) {
		if (dragged < 0) return;
		const next = lines().findIndex((line) => {
			const box = line.getBoundingClientRect();
			return event.clientY < box.bottom;
		});
		const to = next < 0 ? rows.length - 1 : next;
		if (to === dragged) return;
		const step = to > dragged ? 1 : -1;
		while (dragged !== to) {
			swap(dragged, dragged + step);
			dragged += step;
		}
	}
	function drop() {
		dragged = -1;
	}
	function cancelDrag(event: KeyboardEvent) {
		if (dragged < 0 || event.key !== 'Escape') return;
		event.stopPropagation();
		rows = before;
		drop();
	}

	function focusCell(row: number, col: number) {
		const rowEl = grid?.querySelectorAll('[data-row]')[row];
		const target = rowEl?.querySelectorAll<HTMLElement>('[data-cell] input, [data-cell] button')[
			col
		];
		target?.focus();
		if (target instanceof HTMLInputElement) target.select();
	}

	/** Enter and the arrow keys move between rows, like in a spreadsheet; Tab walks across. */
	function keys(event: KeyboardEvent, row: number, col: number) {
		if (moveLabels && event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
			event.preventDefault();
			return move(row, event.key === 'ArrowUp' ? -1 : 1);
		}
		const down = event.key === 'Enter' || event.key === 'ArrowDown';
		const up = event.key === 'ArrowUp';
		if (!down && !up) return;
		const at = event.target as HTMLElement;
		// The arrows change the part of a date that is marked.
		if (
			event.key !== 'Enter' &&
			at.matches('[type="date"], [type="time"], [type="datetime-local"]')
		)
			return;
		if (at.getAttribute('aria-haspopup') || at.getAttribute('role') === 'combobox') return;
		event.preventDefault();
		if (up) return focusCell(Math.max(0, row - 1), col);
		if (row === rows.length - 1) {
			if (event.key === 'ArrowDown' || readOnly || rows.length >= max) return;
			rows = [...rows, blank()];
			queueMicrotask(() => focusCell(row + 1, col));
		} else focusCell(row + 1, col);
	}
</script>

<svelte:window onkeydowncapture={cancelDrag} />

<!-- A drag starts at a line's number, and the pointer is then followed by the whole grid. -->
<div
	class="miral-grid"
	role="table"
	aria-label={label}
	onpointermove={drag}
	onpointerup={drop}
	onpointercancel={drop}
>
	<div class="overflow-x-auto" role="presentation" bind:this={grid} {...tools.events}>
		<div
			class="miral-grid-lines"
			style:--miral-cols={template}
			style:--miral-cols-narrow={narrow}
			style:--miral-cols-phone={phone}
		>
			<div role="row" class="miral-grid-head">
				<span role="columnheader" aria-hidden="true"></span>
				{#each columns as column, at (column.key)}
					<span
						role="columnheader"
						data-fold={folds(column, at)}
						class={atEnd(column)
							? 'text-end'
							: column.kind === 'switch' || column.kind === 'note'
								? 'text-center'
								: ''}
					>
						{#if column.hideLabel}<span class="sr-only">
								{column.label}
							</span>{:else}{column.label}{/if}
					</span>
				{/each}
				{#if actionCount}<span role="columnheader" aria-label={removeLabel}></span>{/if}
			</div>
			{#each rows as row, index (index)}
				<div
					role="row"
					data-row
					data-dirty={dirty(row) || undefined}
					data-dragged={dragged === index || undefined}
					class="miral-grid-row"
				>
					<!-- For the pointer only: the keyboard moves a line with Alt and the arrow keys. -->
					<span
						class="miral-grid-gutter"
						data-grip={canDrag || undefined}
						aria-hidden="true"
						onpointerdown={(event) => grab(event, index)}
					>
						{index + 1}
					</span>
					{#each columns as column, col (column.key)}
						{const fixed = $derived(column.fixed?.(row as never))}
						<!-- The keys come from the input inside; the cell only listens as they bubble. -->
						<!-- svelte-ignore a11y_interactive_supports_focus -->
						<div
							role="cell"
							data-cell
							class="miral-grid-cell"
							data-fold={folds(column, col)}
							style:--miral-fold-place={foldPlace(col)}
							data-label={column.label}
							data-quiet={column.quiet?.(row as never) || undefined}
							onkeydown={(e) => keys(e, index, col)}
						>
							{#if column.kind === 'output' || fixed !== undefined}
								<span class={['w-full truncate px-2 tabular-nums', atEnd(column) && 'text-end']}>
									{fixed ?? column.value?.(row as never) ?? ''}
								</span>
							{:else if column.kind === 'action'}
								{const text = $derived(column.value?.(row as never) ?? '')}
								<button
									type="button"
									class="miral-grid-action"
									aria-label={`${column.label}: ${text}`}
									aria-expanded={column.expanded?.(row as never)}
									aria-controls={column.expanded?.(row as never) === undefined
										? undefined
										: `${uid}-${index}`}
									onclick={() => column.onpress?.(row as never)}
								>
									{text}
								</button>
							{:else if column.kind === 'select'}
								<Select
									items={choices(column, row)}
									value={asText(cell(row, column.key))}
									aria-label={column.label}
									clearLabel={column.clearLabel}
									disabled={readOnly}
									onValueChange={(next) => {
										set(row, column.key, next);
										column.onpick?.(
											row as never,
											choices(column, row).find((one) => one.value === next)
										);
									}}
								/>
							{:else if column.kind === 'many'}
								{const groups = $derived(column.groups?.(row as never) ?? [])}
								{#if groups.length}
									<MultiSelect
										{groups}
										value={(cell(row, column.key) as string[] | undefined) ?? []}
										aria-label={column.label}
										placeholder={column.placeholder}
										disabled={readOnly}
										onValueChange={(next) => set(row, column.key, next)}
									/>
								{/if}
							{:else if column.kind === 'lookup' && column.source}
								{const source = $derived(
									typeof column.source === 'function' ? column.source(row as never) : column.source
								)}
								{const tail = $derived(column.tail?.(row as never))}
								{#if source}
									<Lookup
										{source}
										free={column.free}
										value={asText(cell(row, column.key))}
										aria-label={column.label}
										placeholder={column.placeholder}
										disabled={readOnly}
										onValueChange={(next, option) => {
											set(row, column.key, next);
											column.onpick?.(row as never, option);
										}}
									/>
									{#if tail}<span class="miral-grid-tail">{tail}</span>{/if}
								{/if}
							{:else if column.kind === 'note'}
								<span class="flex w-full justify-center">
									<Popover title={column.label}>
										{#snippet trigger()}
											{#if asText(cell(row, column.key))}
												<MessageSquareTextIcon class="size-4" aria-label={column.label} />
											{:else}
												<MessageSquareIcon
													class="size-4 text-muted-foreground"
													aria-label={column.label}
												/>
											{/if}
										{/snippet}
										<Input
											aria-label={column.label}
											readonly={readOnly}
											maxlength={column.maxlength}
											bind:value={
												() => asText(cell(row, column.key)), (next) => set(row, column.key, next)
											}
										/>
									</Popover>
								</span>
							{:else if column.kind === 'switch'}
								<span class="miral-grid-switch flex w-full">
									<Switch
										aria-label={column.label}
										disabled={readOnly}
										checked={cell(row, column.key) === true}
										onCheckedChange={(next: boolean) => set(row, column.key, next === true)}
									/>
								</span>
							{:else}
								<Input
									type={NATIVE[column.kind ?? ''] ?? 'text'}
									aria-label={column.label}
									readonly={readOnly}
									placeholder={column.placeholder}
									maxlength={column.maxlength}
									inputmode={column.kind === 'number' ? 'decimal' : undefined}
									class={column.kind === 'number' ? 'text-end tabular-nums' : ''}
									bind:value={
										() => asText(cell(row, column.key)), (next) => set(row, column.key, next)
									}
								/>
							{/if}
						</div>
					{/each}
					{#if actions}
						{const entries = $derived(menu(row, index))}
						<div role="cell" class="miral-grid-end">
							{#if entries.length > 0}
								<Menu onAction={(id: string) => choose(entries.find((one) => one.id === id))}>
									<MenuTrigger
										aria-label={actionsLabel}
										title={actionsLabel}
										class="miral-iconbutton"
									>
										<EllipsisVerticalIcon aria-hidden="true" />
									</MenuTrigger>
									<MenuContent aria-label={actionsLabel} align="end" class="min-w-44">
										{#each entries as { id, label, icon: Icon } (id)}
											<MenuItem value={id}>
												<Icon />
												{label}
											</MenuItem>
										{/each}
									</MenuContent>
								</Menu>
							{/if}
						</div>
					{:else if actionCount}<div role="cell" class="miral-grid-end">
							{#if dragged < 0 && tools.shows(index)}
								{#if duplicateLabel}
									<IconButton
										icon={CopyIcon}
										label={duplicateLabel}
										disabled={rows.length >= max}
										onclick={() => duplicate(index)}
									/>
								{/if}
								{#if moveLabels}
									<IconButton
										icon={ArrowUpIcon}
										label={moveLabels.up}
										disabled={index === 0}
										onclick={() => move(index, -1)}
									/>
									<IconButton
										icon={ArrowDownIcon}
										label={moveLabels.down}
										disabled={index === rows.length - 1}
										onclick={() => move(index, 1)}
									/>
								{/if}
								{#if min < max}
									<IconButton
										icon={Trash2Icon}
										label={removeLabel}
										disabled={rows.length <= min}
										onclick={() =>
											onremove ? onremove(row, index) : (rows = rows.filter((_, i) => i !== index))}
									/>
								{/if}
							{/if}
						</div>{/if}
				</div>
				{#if detail && shown(row, index)}
					<div role="row" class="miral-grid-detail" id={`${uid}-${index}`}>
						<div role="cell">{@render detail(row)}</div>
					</div>
				{/if}
			{/each}
			{#if !readOnly && rows.length < max}<button
					type="button"
					class="miral-grid-add"
					onclick={() => {
						rows = [...rows, blank()];
						queueMicrotask(() => focusCell(rows.length - 1, 0));
					}}
				>
					<span class="text-base leading-none" aria-hidden="true">+</span>
					{addLabel}
				</button>{/if}
		</div>
	</div>
</div>

{#if asking}
	<ConfirmDialog
		bind:open={asked}
		title={asking.label}
		description={asking.confirm}
		confirmLabel={asking.label}
		{cancelLabel}
		danger={asking.danger}
		onconfirm={() => asking?.run()}
	/>
{/if}
