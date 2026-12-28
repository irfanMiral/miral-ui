<script lang="ts">
	import { GiftIcon } from '@lucide/svelte';
	import { DefList, LineGrid, PageView, Section, StatGrid, Table } from '../lib';

	interface Line {
		product: string;
		quantity: string;
		price: string;
		gift: boolean;
		due: string;
	}
	let lines = $state<Line[]>([
		{ product: 'Latte', quantity: '2', price: '95,00', gift: false, due: '2026-05-04T09:30' },
		{ product: 'Cheesecake', quantity: '1', price: '140,00', gift: true, due: '2026-05-04T14:00' }
	]);
	const sales = [
		{ day: 'Monday', orders: 42, total: '€8,420.00' },
		{ day: 'Tuesday', orders: 37, total: '€7,115.00' },
		{ day: 'Wednesday', orders: 51, total: '€10,290.00' }
	];
</script>

<PageView title="Numbers and tables" facts={[{ label: 'Period', value: 'This week' }]}>
	<StatGrid
		items={[
			{ label: 'Sales', value: '€25,825.00', hint: '+12% on last week' },
			{ label: 'Orders', value: '130' },
			{ label: 'Average order', value: '€198.65' },
			{ label: 'New customers', value: '18' }
		]}
	/>
	<Section title="Line grid" hint="Rows inside a record. Enter on the last row adds one.">
		<LineGrid
			label="Order lines"
			bind:rows={lines}
			columns={[
				{ key: 'product', label: 'Product', width: 'minmax(0, 2fr)' },
				{ key: 'quantity', label: 'Quantity', width: '7rem', kind: 'number' },
				{ key: 'price', label: 'Price', width: '9rem', kind: 'number' },
				{ key: 'gift', label: 'Gift', width: '4rem', kind: 'switch' },
				{ key: 'due', label: 'Ready at', width: '13rem', kind: 'datetime' }
			]}
			addLabel="Add line"
			removeLabel="Remove line"
			duplicateLabel="Copy line"
			moveLabels={{ up: 'Move up', down: 'Move down' }}
			blank={() => ({ product: '', quantity: '1', price: '', gift: false, due: '' })}
			actionsLabel="Line actions"
			actions={(line) => [
				{
					id: 'gift',
					label: 'Toggle gift',
					icon: GiftIcon,
					run: () => {
						line.gift = !line.gift;
					}
				}
			]}
		/>
	</Section>
	<div class="grid gap-4 xl:grid-cols-2">
		<Section title="Table" hint="Static figures. Records use a list.">
			<Table
				rows={sales}
				rowKey={(row) => row.day}
				label="Sales by day"
				empty="No sales yet"
				under={sold}
				openLabel={{ open: 'Show the orders', close: 'Hide the orders' }}
				columns={[
					{ id: 'day', header: 'Day', value: (row) => row.day, total: 'Total' },
					{ id: 'orders', header: 'Orders', align: 'end', value: (row) => row.orders, total: 130 },
					{
						id: 'total',
						header: 'Sales',
						align: 'end',
						value: (row) => row.total,
						total: '€25,825.00'
					}
				]}
			/>
		</Section>
		<Section title="Definition list">
			<DefList
				layout="rows"
				items={[
					{ label: 'Subtotal', value: '€330.00' },
					{ label: 'VAT', value: '€33.00' },
					{ label: 'Total', value: '€363.00' }
				]}
			/>
		</Section>
	</div>
</PageView>

{#snippet sold(row: (typeof sales)[number])}{row.orders} orders on {row.day}{/snippet}
