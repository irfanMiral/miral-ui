<script lang="ts">
	import Table from '../controls/Table.svelte';
	import Section from './Section.svelte';
	const rows = [{ id: 'a' }, { id: 'b' }];
</script>

<Section title="Payments">
	<Table
		{rows}
		rowKey={(row) => row.id}
		label="Payments"
		empty="None"
		columns={[{ id: 'id', header: 'Id', value: (row) => row.id }]}
	/>
</Section>
