<script lang="ts">
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import ListView from './ListView.svelte';
	import FormView from './FormView.svelte';

	interface Row {
		id: string;
		name: string;
	}
	interface Props {
		onload?: () => void;
	}
	const { onload }: Props = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);

	// Rows are the same reactive objects on every read, as a live store hands them over.
	let items = $state<Row[]>([
		{ id: 'a', name: 'Alpha' },
		{ id: 'b', name: 'Beta' }
	]);
	let fresh = $state<Row[]>([]);
	let gone = $state<string[]>([]);
	let saved = $state({ name: 'Alpha', price: '5' });
</script>

{#snippet nameCell(row: Row)}{row.name}{/snippet}

<ListView
	base="/things"
	query={new URLSearchParams('')}
	scope="things"
	load={async () => {
		onload?.();
		return {
			items,
			total: items.length,
			live: {
				get fresh() {
					return fresh;
				},
				get gone() {
					return gone;
				},
				take() {
					const taken = fresh;
					fresh = [];
					return taken;
				}
			}
		};
	}}
	columns={[{ id: 'name', header: 'Name', cell: nameCell }]}
	labels={{
		live: { fresh: (n) => `${n} new`, show: 'Show', gone: 'No longer there' },
		search: 'Search',
		table: 'Things',
		empty: 'Nothing',
		failed: 'Could not load',
		pagination: 'Pages',
		previous: 'Previous',
		next: 'Next',
		summary: (a, b, c) => `${a}-${b} of ${c}`
	}}
/>
<FormView
	tabId="t1"
	fields={[
		{ name: 'name', label: 'Name' },
		{ name: 'price', label: 'Price' }
	]}
	initial={{ ...saved }}
	submit={async () => {}}
	errorText={() => 'No'}
	labels={{
		save: 'Save',
		saving: 'Saving',
		saved: 'Saved',
		cancel: 'Cancel',
		elsewhere: { note: (f) => `Changed elsewhere: ${f}`, keep: 'Keep mine', take: 'Take theirs' }
	}}
/>
<button type="button" onclick={() => (items[0].name = 'Alpha 2')}>rename</button>
<button type="button" onclick={() => (fresh = [{ id: 'c', name: 'Gamma' }])}>arrive</button>
<button type="button" onclick={() => (gone = ['b'])}>remove</button>
<button type="button" onclick={() => workbench.invalidate('things')}>invalidate things</button>
<button type="button" onclick={() => workbench.invalidate('dashboard')}>
	invalidate dashboard
</button>
<button type="button" onclick={() => (saved = { name: 'Theirs', price: '9' })}>theirs</button>
