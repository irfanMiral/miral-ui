<script lang="ts">
	import {
		Badge,
		Button,
		getWorkbench,
		ListView,
		Text,
		toast,
		type RowGroup,
		type ViewProps
	} from '../lib';
	import {
		acceptAll,
		counts,
		findMatches,
		isSingle,
		money,
		offerOf,
		offerSource,
		saveMatch,
		states,
		type Match
	} from './offers.svelte';

	const { query }: ViewProps = $props();
	const workbench = getWorkbench();
	const ways = [
		{ value: 'code', label: 'Code' },
		{ value: 'account', label: 'To the account' }
	];
	const guesses = (group: RowGroup<Match>) => group.rows.filter((row) => row.guess).length;
</script>

{#snippet name(row: Match)}{row.name}{/snippet}
{#snippet offer(row: Match)}{offerOf(row.offer)?.name}{/snippet}
{#snippet price(row: Match)}{money(row.price)}{/snippet}
{#snippet cost(row: Match)}{offerOf(row.offer) ? money(offerOf(row.offer)!.cost) : ''}{/snippet}
{#snippet state(row: Match)}
	{#if row.offer}
		<Badge tone={row.guess ? 'warning' : 'success'}>{row.guess ? 'Suggested' : 'Linked'}</Badge>
	{/if}
{/snippet}
{#snippet delivery(row: Match)}{ways.find((way) => way.value === row.delivery)?.label}{/snippet}
{#snippet from(row: Match)}{row.from}{/snippet}
{#snippet acceptEvery()}
	<Button
		type="button"
		variant="secondary"
		disabled={counts.guess === 0}
		onclick={async () => {
			await acceptAll();
			workbench.invalidate();
		}}
	>
		Accept all suggestions
	</Button>
{/snippet}
{#snippet game(group: RowGroup<Match>)}
	<Text strong>{group.name}</Text>
	{#if guesses(group) > 0}
		<Button
			type="button"
			variant="ghost"
			onclick={async () => {
				await acceptAll(group.id);
				workbench.invalidate();
			}}
		>
			Accept suggestions ({guesses(group)})
		</Button>
	{/if}
{/snippet}

<ListView
	base="/matching"
	{query}
	limit={20}
	load={findMatches}
	toolbar={acceptEvery}
	rowName={(row) => (isSingle(row) ? row.name : `${row.game} ${row.name}`)}
	rowState={(row) => states.get(row.id)}
	grouping={{ by: (row) => (isSingle(row) ? null : row.game), line: game }}
	filters={[
		{
			name: 'view',
			label: 'Products',
			items: [
				{ value: '', label: 'All products' },
				{ value: 'guess', label: `Suggested (${counts.guess})` },
				{ value: 'open', label: `Not linked (${counts.open})` },
				{ value: 'done', label: `Linked (${counts.done})` }
			]
		}
	]}
	columns={[
		{ id: 'name', header: 'Product', width: '10rem', minWidth: '8rem', cell: name },
		{
			id: 'offer',
			header: 'Bought as',
			minWidth: '16rem',
			cell: offer,
			edit: {
				kind: 'lookup',
				open: true,
				placeholder: 'Search the offers',
				source: offerSource,
				// Only a product that nobody offers yet is worth a question.
				extra: (row) =>
					row.offer
						? undefined
						: {
								label: (typed) =>
									typed ? `Ask the supplier for "${typed}"` : `Ask the supplier for ${row.name}`,
								run: (row) => void toast(`Asked for ${row.game} ${row.name}`)
							},
				proposed: (row) => row.guess,
				value: (row) => row.offer,
				change: (row, text) => ({ ...row, offer: text, guess: false }),
				save: saveMatch
			}
		},
		{ id: 'state', header: 'State', width: '7rem', cell: state },
		{ id: 'cost', header: 'Costs', width: '6rem', align: 'end', cell: cost },
		{
			id: 'price',
			header: 'Sells for',
			width: '6rem',
			align: 'end',
			sort: true,
			cell: price,
			edit: {
				kind: 'number',
				invalid: (row) =>
					`${row.name} needs a price of at least ${money(offerOf(row.offer)?.cost ?? 0.01)}.`,
				value: (row) => String(row.price),
				change: (row, text) =>
					Number(text) >= (offerOf(row.offer)?.cost ?? 0.01)
						? { ...row, price: Number(text) }
						: undefined,
				save: saveMatch
			}
		},
		{
			id: 'delivery',
			header: 'Delivery',
			width: '9rem',
			minWidth: '8rem',
			cell: delivery,
			edit: {
				kind: 'choice',
				items: ways,
				value: (row) => row.delivery,
				change: (row, text) => ({ ...row, delivery: text }),
				save: saveMatch
			}
		},
		{
			id: 'from',
			header: 'On sale from',
			width: '9rem',
			minWidth: '8rem',
			cell: from,
			edit: {
				kind: 'date',
				labels: { open: 'Open calendar', previous: 'Previous month', next: 'Next month' },
				value: (row) => row.from,
				change: (row, text) => ({ ...row, from: text }),
				save: saveMatch
			}
		},
		{
			id: 'live',
			header: 'In the shop',
			width: '6.5rem',
			cell: name,
			edit: {
				kind: 'yes',
				value: (row) => (row.live ? '1' : ''),
				change: (row, text) => ({ ...row, live: text === '1' }),
				save: saveMatch
			}
		}
	]}
	labels={{
		search: 'Search products',
		refresh: 'Reload',
		edit: {
			hint: 'Click, or press F2 on the row, to edit',
			invalid: 'That value cannot be used.',
			failed: 'Could not save the change.'
		},
		table: 'Products and offers',
		empty: 'Nothing left to do here.',
		failed: 'Could not load the list.',
		pagination: 'Pages',
		previous: 'Previous',
		next: 'Next',
		summary: (from, to, total) => `${from}-${to} / ${total}`,
		perPage: 'Rows per page'
	}}
/>
