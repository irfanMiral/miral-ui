<script lang="ts">
	import { PackageIcon } from '@lucide/svelte';
	import LineGrid from './LineGrid.svelte';

	interface Row {
		name: string;
		cost: string;
		stock: string;
	}
	let rows = $state<Row[]>([
		{ name: 'Tea', cost: '1', stock: '4' },
		{ name: 'Cake', cost: '2', stock: '0' }
	]);
	let open = $state<string[]>([]);
	let pressed = $state('');
	const key = (row: Row) => row.name;
</script>

<LineGrid
	label="Lines"
	bind:rows
	bind:open
	rowKey={key}
	addLabel="Add"
	removeLabel="Remove"
	actionsLabel="Row actions"
	blank={() => ({ name: '', cost: '', stock: '' })}
	cancelLabel="Keep"
	actions={(row) => [
		{
			id: 'drop',
			label: 'Drop',
			icon: PackageIcon,
			danger: true,
			confirm: 'Really drop it?',
			run: () => {
				pressed = `drop ${row.name}`;
			}
		},
		{
			id: 'buy',
			label: 'Buy',
			icon: PackageIcon,
			run: () => {
				pressed = `buy ${row.name}`;
			}
		}
	]}
	columns={[
		{ key: 'name', label: 'Name', width: 'minmax(8rem, 2fr)' },
		{ key: 'cost', label: 'Cost', width: '5rem', fold: true },
		{
			key: 'stock',
			label: 'Stock',
			width: '5rem',
			kind: 'action',
			value: (row: Row) => row.stock,
			expanded: (row: Row) => open.includes(row.name),
			onpress: (row: Row) =>
				(open = open.includes(row.name)
					? open.filter((one) => one !== row.name)
					: [...open, row.name])
		}
	]}
>
	{#snippet detail(row)}
		<p>Codes of {row.name}</p>
	{/snippet}
</LineGrid>
<output>{pressed}</output>
