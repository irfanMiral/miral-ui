<script module lang="ts">
	import type { Snippet } from 'svelte';

	export interface TableColumn<Row> {
		id: string;
		header: string;
		/** Numbers and money align to the end. */
		align?: 'start' | 'end';
		/** Plain text of the cell. Use `cellContent` for anything richer. */
		value?: (row: Row) => string | number;
		/** Rich cell, like a link or a badge. Wins over `value`. */
		cellContent?: Snippet<[Row]>;
		/** Total shown in the footer row. */
		total?: string | number;
		/** Width like `8rem`; the rest share what is left. */
		width?: string;
	}
</script>

<script lang="ts" generics="T">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import IconButton from '../components/IconButton.svelte';
	import { fitTable } from './fit-tables';

	interface Props {
		columns: TableColumn<T>[];
		rows: T[];
		/** A stable key per row, never the index. */
		rowKey: (row: T) => string;
		/** Names the table for screen readers and agents. */
		label: string;
		/** Shown when there are no rows. */
		empty: string;
		/** Marks a row, like a stock line below its minimum. */
		rowTone?: (row: T) => 'danger' | undefined;
		class?: string;
		/** What opens under a row, like the codes of a line. A button at the start of each row that has
		 *  something (`canOpen`) opens and closes it. */
		under?: Snippet<[T]>;
		/** Which rows have something under them; all of them by default. */
		canOpen?: (row: T) => boolean;
		/** Names the button of a row, for screen readers and its tooltip. Needed with `under`. */
		openLabel?: { open: string; close: string };
		/** The keys of the rows that are open. Bind it to open a row from outside. */
		opened?: string[];
	}

	let {
		columns,
		rows,
		rowKey,
		label,
		empty,
		rowTone,
		class: className,
		under,
		canOpen,
		openLabel = { open: '', close: '' },
		opened = $bindable([])
	}: Props = $props();
	const toggle = (key: string) =>
		(opened = opened.includes(key) ? opened.filter((k) => k !== key) : [...opened, key]);
	const span = $derived(columns.length + (under ? 1 : 0));
	/** The column that names a record: the first with a name of its own. */
	const lead = $derived(columns.find((c) => c.header)?.id);
	const hasTotals = $derived(columns.some((c) => c.total !== undefined));
</script>

<!-- Its rows scroll when the page would else be higher than its pane; head and totals stay. -->
<div
	class={['miral-table-wrap', className]}
	data-several={columns.length > 2 || undefined}
	{@attach fitTable}
>
	<table class="miral-table" aria-label={label}>
		<thead>
			<tr>
				{#if under}<th scope="col" data-toggle aria-label={openLabel.open}></th>{/if}
				{#each columns as col (col.id)}
					<th scope="col" data-align={col.align} style:width={col.width}>{col.header}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row (rowKey(row))}
				{const key = $derived(rowKey(row))}
				{const isOpen = $derived(opened.includes(key))}
				<tr data-tone={rowTone?.(row)}>
					{#if under}
						<td data-toggle>
							{#if canOpen?.(row) ?? true}
								<IconButton
									icon={isOpen ? ChevronDownIcon : ChevronRightIcon}
									label={isOpen ? openLabel.close : openLabel.open}
									size="xs"
									aria-expanded={isOpen}
									onclick={() => toggle(key)}
								/>
							{/if}
						</td>
					{/if}
					{#each columns as col (col.id)}
						<td
							data-align={col.align}
							data-name={col.header || undefined}
							data-lead={col.id === lead || undefined}
						>
							{#if col.cellContent}
								{@render col.cellContent(row)}
							{:else}
								{col.value?.(row) ?? ''}
							{/if}
						</td>
					{/each}
				</tr>
				{#if under && isOpen}
					<tr data-under>
						<td data-toggle></td>
						<td colspan={span - 1}>{@render under(row)}</td>
					</tr>
				{/if}
			{:else}
				<tr data-empty>
					<td colspan={span}>{empty}</td>
				</tr>
			{/each}
		</tbody>
		{#if hasTotals && rows.length > 0}
			<tfoot>
				<tr>
					{#if under}<td></td>{/if}
					{#each columns as col (col.id)}
						<td data-align={col.align} data-name={col.header || undefined}>{col.total ?? ''}</td>
					{/each}
				</tr>
			</tfoot>
		{/if}
	</table>
</div>
