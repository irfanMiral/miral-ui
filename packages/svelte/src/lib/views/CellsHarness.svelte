<script lang="ts">
	import { Trash2Icon } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { setShell, ShellState } from '../kernel/shell-state.svelte';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import Toaster from '../shell/Toaster.svelte';
	import ListView from './ListView.svelte';
	import type { ListQuery, RowAction, RowGroup, RowState } from './types';

	interface Row {
		id: string;
		name: string;
		game: string;
		color: string;
		day: string;
		live: boolean;
		offer: string;
		offerName: string;
	}
	interface Props {
		rows: Row[];
		total?: number;
		query?: string;
		/** The offer is a field all the time. */
		open?: boolean;
		proposed?: boolean;
		phone?: boolean;
		grouped?: boolean;
		serverSort?: boolean;
		states?: Record<string, RowState>;
		onload?: (query: ListQuery) => void;
		onsave?: (row: Row) => Promise<void> | void;
		onextra?: (row: Row, typed: string) => void;
		online?: () => void;
		/** The names of the row's actions. */
		actions?: string[];
		onaction?: (id: string, action: string) => void;
		/** Adds the boxes that tick rows. */
		bulk?: boolean;
		/** Refuses every color, for this reason. */
		invalid?: (row: Row, text: string) => string | undefined;
		/** Only this row has the extra entry. */
		extraFor?: string;
		/** Draws a button of the page in the toolbar. */
		onown?: () => void;
		navigated?: (url: string) => void;
	}
	const {
		rows,
		total = rows.length,
		query = '',
		open = false,
		proposed = false,
		phone = false,
		grouped = false,
		serverSort = false,
		states,
		onload,
		onsave = () => {},
		onextra,
		online,
		actions,
		onaction,
		bulk = false,
		invalid,
		extraFor,
		onown,
		navigated
	}: Props = $props();

	setWorkbench(new Workbench('test', (url) => navigated?.(url), false));
	if (untrack(() => phone)) {
		const shell = new ShellState(true);
		Object.defineProperty(shell, 'mobile', { value: true });
		setShell(shell);
	}
	const offers = ['Alpha', 'Beta', 'Gamma'].map((label) => ({
		value: label.toLowerCase(),
		label,
		hint: 'Shop',
		end: '5 left'
	}));
	const save = (row: Row) => onsave(row);
	const toAction = (row: Row, id: string): RowAction => ({
		id,
		label: id,
		icon: Trash2Icon,
		run: () => onaction?.(row.id, id)
	});
	const extra = $derived(
		onextra && { label: (typed: string) => `New ${typed}`.trim(), run: onextra }
	);
</script>

{#snippet name(row: Row)}{row.name}{/snippet}
{#snippet color(row: Row)}{row.color}{/snippet}
{#snippet day(row: Row)}{row.day}{/snippet}
{#snippet offer(row: Row)}{row.offerName}{/snippet}
{#snippet line(group: RowGroup<Row>)}
	<b>{group.name}</b>
	<button type="button" onclick={online}>Match all</button>
{/snippet}

{#snippet own()}<button type="button" onclick={onown}>Match everything</button>{/snippet}

<ListView
	base="/cells"
	toolbar={onown && own}
	rowActions={actions && ((row) => actions.map((id) => toAction(row, id)))}
	bulk={bulk ? [{ id: 'none', label: 'None', run: () => {} }] : []}
	query={new URLSearchParams(query)}
	limit={5}
	grouping={grouped
		? { by: (row) => row.game || null, name: (row) => `Game ${row.game}`, line: online && line }
		: undefined}
	rowState={states && ((row) => states[row.id])}
	rowName={(row) => row.name}
	load={async (request) => {
		onload?.(request);
		return { items: rows, total };
	}}
	columns={[
		{ id: 'name', header: 'Name', cell: name, sort: serverSort || ((row: Row) => row.name) },
		{
			id: 'color',
			header: 'Color',
			cell: color,
			edit: {
				kind: 'choice',
				items: ['red', 'blue'].map((value) => ({ value, label: value })),
				value: (row) => row.color,
				invalid,
				change: (row, text) => (invalid ? undefined : { ...row, color: text }),
				save
			}
		},
		{
			id: 'day',
			header: 'Day',
			cell: day,
			edit: {
				kind: 'date',
				labels: { open: 'Calendar', previous: 'Earlier', next: 'Later' },
				value: (row) => row.day,
				change: (row, text) => ({ ...row, day: text }),
				save
			}
		},
		{
			id: 'live',
			header: 'Live',
			cell: name,
			edit: {
				kind: 'yes',
				value: (row) => (row.live ? '1' : ''),
				change: (row, text) => ({ ...row, live: text === '1' }),
				save
			}
		},
		{
			id: 'offer',
			header: 'Offer',
			cell: offer,
			edit: {
				kind: 'lookup',
				open,
				placeholder: 'Choose',
				proposed: () => proposed,
				source: {
					empty: 'None',
					name: (value) => offers.find((one) => one.value === value)?.label ?? '',
					search: async (typed) =>
						offers.filter((one) => one.label.toLowerCase().includes(typed.toLowerCase()))
				},
				extra: extraFor ? (row) => (row.id === extraFor ? extra : undefined) : extra,
				value: (row) => row.offer,
				change: (row, text, option) => ({
					...row,
					offer: text,
					offerName: option?.label ?? row.offerName
				}),
				save
			}
		}
	]}
	labels={{
		edit: { hint: 'Click or F2', invalid: 'No', failed: 'Not saved' },
		rowActions: 'More',
		bulk: {
			selected: (n) => `${n} selected`,
			clear: 'Clear',
			selectAll: 'Select all',
			cancel: 'Cancel',
			undo: 'Undo',
			undoFailed: 'Could not undo'
		},
		search: 'Search',
		table: 'Cells',
		empty: 'Nothing here',
		failed: 'Could not load',
		pagination: 'Pages',
		previous: 'Previous',
		next: 'Next',
		summary: (a, b, c) => `${a}-${b} of ${c}`
	}}
/>
<Toaster closeLabel="Close" />
