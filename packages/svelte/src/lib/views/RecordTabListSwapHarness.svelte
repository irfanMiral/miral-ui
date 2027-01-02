<script lang="ts">
	import ViewHost from '../kernel/ViewHost.svelte';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import FormView from './FormView.svelte';
	import ListView from './ListView.svelte';
	import RecordView from './RecordView.svelte';

	interface Row {
		id: string;
		name: string;
	}
	interface Props {
		onerror?: (error: unknown) => void;
	}
	const { onerror }: Props = $props();

	const workbench = new Workbench('test', () => undefined);
	setWorkbench(workbench);

	const rows: Row[] = [
		{ id: 'a', name: 'Alpha' },
		{ id: 'b', name: 'Beta' }
	];
	const labels = {
		save: 'Save',
		saving: 'Saving',
		saved: 'Saved',
		cancel: 'Cancel',
		apply: 'Apply',
		unsaved: 'Unsaved',
		keep: 'Keep'
	};
</script>

{#snippet detailsTab()}
	<FormView
		tabId="tab-1"
		initial={{ name: 'Northwind' }}
		fields={[{ name: 'name', label: 'Name' }]}
		submit={async () => undefined}
		alternative={{ label: 'Draft', submit: async () => undefined }}
		errorText={(e) => String(e)}
		{labels}
	/>
{/snippet}

{#snippet usageTab()}
	<ListView
		base="/usage"
		query={new URLSearchParams()}
		load={async () => ({ items: rows, total: rows.length })}
		columns={[{ id: 'name', header: 'Name', cell: nameCell }]}
		labels={{
			search: 'Search usage',
			table: 'Usage',
			empty: 'Nothing here',
			failed: 'Could not load',
			pagination: 'Pages',
			previous: 'Previous',
			next: 'Next',
			summary: (a, b, c) => `${a}-${b} of ${c}`
		}}
	/>
{/snippet}

{#snippet nameCell(row: Row)}
	{row.name}
{/snippet}

{#snippet linesTab()}
	<ListView
		base="/lines"
		query={new URLSearchParams()}
		load={async () => ({ items: rows, total: rows.length })}
		columns={[{ id: 'name', header: 'Name', cell: nameCell }]}
		labels={{
			search: 'Search lines',
			table: 'Lines',
			empty: 'Nothing here',
			failed: 'Could not load',
			pagination: 'Pages',
			previous: 'Previous',
			next: 'Next',
			summary: (a, b, c) => `${a}-${b} of ${c}`
		}}
	/>
{/snippet}

<div class="h-screen w-full">
	<svelte:boundary {onerror}>
		<ViewHost tabId="tab-1" active visible>
			<RecordView
				title="Northwind"
				facts={[{ label: 'Reference', value: 'AI-7' }]}
				actions={[
					{ id: 'note', label: 'Add note', run: () => undefined },
					{ id: 'off', label: 'Disable', danger: true, run: () => undefined }
				]}
				actionsLabel="Actions"
				tabs={[
					{ id: 'details', label: 'Details', content: detailsTab },
					{ id: 'lines', label: 'Lines', content: linesTab },
					{ id: 'usage', label: 'Usage', content: usageTab }
				]}
			/>
		</ViewHost>
		{#snippet failed(err)}
			<div data-testid="crashed">{err instanceof Error ? err.message : String(err)}</div>
		{/snippet}
	</svelte:boundary>
</div>
