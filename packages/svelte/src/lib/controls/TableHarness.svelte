<script lang="ts">
	import Table from './Table.svelte';

	interface Row {
		id: string;
		name: string;
		paid: number;
	}
	/** `height` puts the table in a pane that high, under a line of text. */
	const { rows, height, under }: { rows: Row[]; height?: number; under?: boolean } = $props();
</script>

{#snippet more(r: Row)}Under {r.name}{/snippet}

{#snippet table()}
	<Table
		{rows}
		rowKey={(r) => r.id}
		label="Payments"
		empty="None"
		under={under ? more : undefined}
		openLabel={{ open: 'Show', close: 'Hide' }}
		columns={[
			{ id: 'name', header: 'Method', value: (r) => r.name },
			{ id: 'paid', header: 'Paid', align: 'end', value: (r) => r.paid, total: 4600 }
		]}
	/>
{/snippet}

{#if height}
	<div class="miral-page" style:height={`${height}px`} style:width="600px" style:overflow="auto">
		<div>
			<p>Above</p>
			{@render table()}
		</div>
	</div>
{:else}{@render table()}{/if}
