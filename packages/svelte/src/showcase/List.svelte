<script lang="ts">
	import { ArchiveIcon, SendIcon } from '@lucide/svelte';
	import { Badge, ListView, toast, type ViewProps } from '../lib';
	import { amount, cities, find, move, store, type Business } from './people';

	const { query }: ViewProps = $props();
	const tones = { active: 'success', trial: 'warning', suspended: 'danger' } as const;
</script>

{#snippet name(row: Business)}<span class="font-medium">{row.name}</span>{/snippet}
{#snippet city(row: Business)}{row.city}{/snippet}
{#snippet plan(row: Business)}{row.plan}{/snippet}
{#snippet monthly(row: Business)}{row.monthly}{/snippet}
{#snippet owner(row: Business)}{row.owner}{/snippet}
{#snippet phone(row: Business)}{row.phone}{/snippet}
{#snippet since(row: Business)}{row.since}{/snippet}
{#snippet sinceYear(row: Business)}{String(row.since).slice(-4)}{/snippet}
{#snippet status(row: Business)}<Badge tone={tones[row.status]}>{row.status}</Badge>{/snippet}

<ListView
	base="/list"
	{query}
	load={async (request) => find(request)}
	rowHref={(row) => `/record/${row.id}`}
	rowName={(row) => row.name}
	onmove={move}
	primary={{ label: 'New business', href: '/record/new' }}
	rowActions={(row) => [
		{
			id: 'invoice',
			label: 'Send invoice',
			icon: SendIcon,
			confirm: `Send an invoice to ${row.name}?`,
			run: () => void toast('Invoice sent')
		}
	]}
	filters={[
		{
			name: 'status',
			label: 'Status',
			items: [
				{ value: '', label: 'All statuses' },
				{ value: 'active', label: 'Active' },
				{ value: 'trial', label: 'Trial' },
				{ value: 'suspended', label: 'Suspended' }
			]
		},
		{
			name: 'plan',
			label: 'Plan',
			more: true,
			items: ['Basic', 'Pro'].map((plan) => ({ value: plan, label: plan }))
		},
		{
			name: 'city',
			label: 'City',
			kind: 'many',
			items: cities.map((city) => ({ value: city, label: city }))
		},
		{ name: 'monthly', label: 'Monthly', kind: 'numbers' },
		{ name: 'since', label: 'Customer since', kind: 'dates' },
		{ name: 'unpaid', label: 'Has unpaid invoices', kind: 'yes' }
	]}
	bulk={[
		{
			id: 'archive',
			label: 'Archive',
			icon: ArchiveIcon,
			primary: true,
			undo: { done: (count) => `${count} archived`, run: () => void toast('Restored') },
			run: () => {}
		},
		// More actions than a narrow window has room for: the rest go into the "..." menu.
		{ id: 'export', label: 'Export selected rows', run: () => {} },
		{ id: 'merge', label: 'Merge into one business', run: () => {} },
		{ id: 'remind', label: 'Send a reminder', run: () => {} }
	]}
	columns={[
		{
			id: 'name',
			header: 'Business',
			width: 'minmax(0, 1fr)',
			minWidth: '12rem',
			sort: (row) => row.name,
			cell: name
		},
		{
			id: 'city',
			header: 'City',
			width: '10rem',
			minWidth: '7rem',
			secondary: true,
			sort: (row) => row.city,
			group: (row) => row.city,
			cell: city
		},
		{
			id: 'plan',
			header: 'Plan',
			width: '8rem',
			minWidth: '5rem',
			secondary: true,
			sort: (row) => row.plan,
			group: (row) => row.plan,
			cell: plan
		},
		{
			id: 'monthly',
			header: 'Monthly',
			width: '9rem',
			minWidth: '7rem',
			align: 'end',
			edit: {
				value: (row) => row.monthly.slice(1),
				change: (row, text) => {
					const monthly = amount(text);
					return monthly === undefined ? undefined : { ...row, monthly };
				},
				save: store
			},
			cell: monthly
		},
		{
			id: 'status',
			header: 'Status',
			width: '9rem',
			minWidth: '8rem',
			sort: (row) => row.status,
			group: (row) => row.status,
			cell: status
		},
		{
			id: 'owner',
			header: 'Owner',
			width: '10rem',
			minWidth: '9rem',
			secondary: true,
			sort: (row) => row.owner,
			edit: {
				value: (row) => row.owner,
				change: (row, text) => (text.trim() ? { ...row, owner: text.trim() } : undefined),
				save: store
			},
			cell: owner
		},
		{
			id: 'phone',
			header: 'Phone',
			width: '11rem',
			minWidth: '10rem',
			secondary: true,
			off: true,
			cell: phone
		},
		{
			id: 'since',
			header: 'Customer since',
			width: '9rem',
			minWidth: '8rem',
			secondary: true,
			sort: (row) => row.since,
			cell: since,
			// With little room the year replaces the whole date before any column leaves.
			short: { width: '4rem', cell: sinceYear }
		}
	]}
	labels={{
		search: 'Search businesses',
		refresh: 'Reload',
		export: 'Export',
		columns: {
			label: 'Columns',
			reset: 'Reset columns',
			arrange: {
				pin: 'Pin',
				unpin: 'Unpin',
				earlier: 'Move earlier',
				later: 'Move later',
				hide: 'Hide'
			}
		},
		views: {
			label: 'Saved views',
			none: 'No saved views yet',
			name: 'Name of the view',
			save: 'Save this view',
			remove: (view) => `Remove ${view}`
		},
		filters: {
			label: 'Filter',
			clear: 'Clear all',
			any: 'Any',
			remove: (filter) => `Remove filter ${filter}`,
			range: {
				open: 'Open calendar',
				previous: 'Previous month',
				next: 'Next month',
				from: 'From',
				to: 'To'
			}
		},
		sortHint: 'Hold Shift to sort by more columns',
		group: { label: 'Group by', none: 'No groups' },
		edit: {
			hint: 'Click, or press F2 on the row, to edit',
			invalid: 'That value cannot be used.',
			failed: 'Could not save the change.'
		},
		table: 'Businesses',
		quick: {
			title: 'Business',
			previous: 'Previous',
			next: 'Next',
			openInTab: 'Open in a tab',
			close: 'Close',
			resize: 'Quick look width'
		},
		empty: 'No business matches.',
		failed: 'Could not load the list.',
		pagination: 'Pages',
		previous: 'Previous',
		next: 'Next',
		summary: (from, to, total) => `${from}-${to} / ${total}`,
		perPage: 'Rows per page',
		bulk: {
			selected: (count) => `${count} selected`,
			clear: 'Clear',
			selectAll: 'Select all',
			cancel: 'Cancel',
			undo: 'Undo',
			undoFailed: 'Could not undo'
		}
	}}
/>
