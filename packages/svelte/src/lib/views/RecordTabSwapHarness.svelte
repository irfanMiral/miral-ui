<script lang="ts">
	import ViewHost from '../kernel/ViewHost.svelte';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import FormView from './FormView.svelte';
	import RecordLoading from './RecordLoading.svelte';
	import RecordView from './RecordView.svelte';
	import TabFormChildHarness from './TabFormChildHarness.svelte';

	interface Props {
		onerror?: (error: unknown) => void;
	}
	const { onerror }: Props = $props();

	const workbench = new Workbench('test', () => undefined);
	setWorkbench(workbench);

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

{#snippet asyncForm()}
	{#await Promise.resolve(true)}
		<RecordLoading />
	{:then}
		<FormView
			tabId="tab-1"
			initial={{ name: '4Story' }}
			fields={[{ name: 'name', label: 'Name' }]}
			submit={async () => undefined}
			errorText={(e) => String(e)}
			{labels}
		/>
	{/await}
{/snippet}

{#snippet storeTab()}
	<TabFormChildHarness />
{/snippet}

{#snippet historyTab()}
	<p>History entries</p>
{/snippet}

<div class="h-screen w-full">
	<svelte:boundary {onerror}>
		<ViewHost tabId="tab-1" active visible>
			<RecordView
				title="4Story"
				tabs={[
					{ id: 'product', label: 'Product', content: asyncForm },
					{ id: 'store', label: 'Store', content: storeTab },
					{ id: 'history', label: 'History', content: historyTab }
				]}
			/>
		</ViewHost>
		{#snippet failed(err)}
			<div data-testid="crashed">{err instanceof Error ? err.message : String(err)}</div>
		{/snippet}
	</svelte:boundary>
</div>
