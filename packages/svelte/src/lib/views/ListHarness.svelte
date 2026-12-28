<script lang="ts">
	import { PencilIcon, Trash2Icon } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { setShell, ShellState } from '../kernel/shell-state.svelte';
	import { setViewHost } from '../kernel/view-host';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import ListView from './ListView.svelte';
	import type { ListFilter, ListQuery, RowMove } from './types';
	import Toaster from '../shell/Toaster.svelte';

	interface Row {
		id: string;
		name: string;
		plan?: string;
	}
	interface Props {
		rows?: Row[];
		total?: number;
		fail?: boolean;
		/** Puts the list in a tab that is on screen or not. */
		visible?: boolean;
		filters?: ListFilter[];
		onload?: (query: ListQuery) => void;
		navigated?: (url: string) => void;
		onbulk?: (ids: string[]) => void;
		/** More bulk actions after the first, to see the ones without room go into the menu. */
		extras?: number;
		/** Makes the bulk action reversible instead of asking first. */
		onundo?: (ids: string[]) => void;
		onmove?: (move: RowMove) => unknown;
		/** Adds more columns, and the words to arrange them. */
		wide?: boolean;
		/** Makes the plan editable, and stores a row that was changed. */
		onsave?: (row: Row) => Promise<Row | void> | void;
		query?: string;
		limit?: number;
		/** A phone, with the tools of an app's list and a main action. */
		phone?: boolean;
		/** The names of the row's actions. */
		actions?: string[];
		onaction?: (id: string, action: string) => void;
		/** Registers a page for the records, so the quick look shows it and not the columns. */
		record?: boolean;
		/** The list does not say what a row is called. */
		unnamed?: boolean;
		/** The window hides the City column (`part`). */
		hideCity?: boolean;
		/** Adds a Note column that is off at the start. */
		offNote?: boolean;
		/** What a press on a row does in place of the quick look. */
		onpress?: (row: Row) => void;
	}
	const {
		rows = [],
		total = rows.length,
		fail = false,
		visible,
		filters,
		onload,
		navigated,
		onbulk,
		extras = 0,
		onundo,
		unnamed = false,
		onmove,
		wide = false,
		onsave,
		query = '',
		limit = 2,
		phone = false,
		actions,
		onaction,
		record = false,
		hideCity = false,
		offNote = false,
		onpress
	}: Props = $props();

	if (untrack(() => phone)) {
		const shell = new ShellState(true);
		Object.defineProperty(shell, 'mobile', { value: true });
		setShell(shell);
	}
	const workbench = new Workbench('test', (url) => navigated?.(url), false);
	setWorkbench(workbench);
	if (untrack(() => hideCity)) workbench.shows = (part) => part !== 'x.city';
	if (untrack(() => record))
		workbench.views.register({
			type: 'thing',
			pattern: '/things/:id',
			title: () => 'Thing',
			component: () => import('./QuickProbe.svelte')
		});
	if (untrack(() => visible) !== undefined)
		setViewHost({
			tabId: 'things',
			active: false,
			embedded: false,
			revision: 0,
			get visible() {
				return visible === true;
			}
		});
</script>

{#snippet planCell(row: Row)}{row.plan}{/snippet}
{#snippet nameCell(row: Row)}{row.name}{/snippet}

<!-- A phone's screen: the list is as wide as the app gives it, not as wide as its content. -->
<div
	style:width={phone ? '360px' : undefined}
	style:padding={phone ? '16px' : undefined}
	style:box-sizing="border-box"
	style:height={phone ? '600px' : undefined}
>
	<ListView
		base="/things"
		query={new URLSearchParams(query)}
		{limit}
		{onmove}
		{onpress}
		{filters}
		load={async (request) => {
			onload?.(request);
			if (fail) throw new Error('down');
			return { items: rows, total };
		}}
		columns={[
			{ id: 'name', header: 'Name', cell: nameCell },
			...(wide
				? ['City', 'Plan', 'Price'].map((header) => ({
						id: header.toLowerCase(),
						part: header === 'City' ? 'x.city' : undefined,
						header,
						width: '20rem',
						minWidth: '20rem',
						sort: (row: Row) => row.name,
						...(phone ? { group: (row: Row) => row.name } : {}),
						cell: nameCell
					}))
				: []),
			...(offNote ? [{ id: 'note', header: 'Note', off: true as const, cell: nameCell }] : []),
			...(onsave
				? [
						{
							id: 'plan',
							header: 'Plan',
							cell: planCell,
							group: (row: Row) => row.plan ?? '',
							sort: (row: Row) => row.plan ?? '',
							edit: {
								value: (row: Row) => row.plan,
								change: (row: Row, text: string) =>
									text.trim() ? { ...row, plan: text } : undefined,
								save: onsave
							}
						}
					]
				: [])
		]}
		primary={phone ? { label: 'New order', href: '/things/new' } : undefined}
		rowActions={actions &&
			((row) =>
				actions.map((id) => ({
					id,
					label: id,
					icon: PencilIcon,
					run: () => onaction?.(row.id, id)
				})))}
		rowHref={(row) => `/things/${row.id}`}
		rowName={unnamed ? undefined : (row) => row.name}
		bulk={onbulk
			? [
					{
						id: 'del',
						label: 'Delete',
						icon: Trash2Icon,
						danger: true,
						...(onundo
							? {
									undo: {
										done: (n: number) => `${n} things deleted`,
										run: (ids: string[]) => onundo(ids)
									}
								}
							: { confirm: (n: number) => `Delete ${n} things?` }),
						run: (ids) => onbulk(ids)
					},
					...Array.from({ length: extras }, (_, at) => ({
						id: `extra-${at}`,
						label: `Extra action number ${at + 1}`,
						run: (ids: string[]) => onbulk(ids)
					}))
				]
			: []}
		labels={{
			bulk: {
				selected: (n) => `${n} selected`,
				clear: 'Clear',
				selectAll: 'Select all',
				cancel: 'Cancel',
				undo: 'Undo',
				undoFailed: 'Could not undo'
			},
			columns: wide
				? {
						label: 'Columns',
						reset: 'Reset',
						arrange: {
							pin: 'Pin',
							unpin: 'Unpin',
							earlier: 'Move earlier',
							later: 'Move later',
							hide: 'Hide'
						}
					}
				: undefined,
			group: { label: 'Group by', none: 'No groups' },
			rowActions: 'Row actions',
			...(phone
				? {
						refresh: 'Reload',
						export: 'Export',
						views: {
							label: 'Views',
							none: 'None',
							name: 'Name',
							save: 'Save',
							remove: (n) => `Remove ${n}`
						}
					}
				: {}),
			filters: {
				label: 'Filter',
				clear: 'Clear all',
				any: 'Any',
				remove: (filter) => `Remove ${filter}`,
				range: { open: 'Calendar', previous: 'Earlier', next: 'Later', from: 'From', to: 'To' }
			},
			edit: { hint: 'Click or F2', invalid: 'Not a plan', failed: 'Not saved' },
			quick: {
				title: 'Quick look',
				previous: 'Previous row',
				next: 'Next row',
				openInTab: 'Open in a tab',
				close: 'Close',
				resize: 'Quick look width'
			},
			search: 'Search things',
			table: 'Things',
			empty: 'Nothing here',
			failed: 'Could not load',
			pagination: 'Pages',
			previous: 'Previous',
			next: 'Next',
			summary: (a, b, c) => `${a}-${b} of ${c}`
		}}
	/>
</div>
{#if onundo || onsave}<Toaster closeLabel="Close" />{/if}
