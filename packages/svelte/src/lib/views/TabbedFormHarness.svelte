<script lang="ts">
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import { setViewHost } from '../kernel/view-host';
	import FormView from './FormView.svelte';

	const { width, rows = 0 }: { width: string; rows?: number } = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);
	setViewHost({ tabId: 't1', active: true, visible: true, embedded: false, revision: 0 });
</script>

{#snippet mainContent()}
	{#each Array.from({ length: rows }, (_, i) => i) as i (i)}
		<p>Line {i}</p>
	{/each}
{/snippet}

<div class="miral-scroll" style:height="700px">
	<div style:width>
		<FormView
			tabId="t1"
			fields={[
				{ name: 'title', label: 'Title', group: 'Description', required: true },
				{ name: 'note', label: 'Note', group: 'Description', type: 'richtext' },
				{ name: 'sku', label: 'SKU', group: 'Product' },
				{ name: 'price', label: 'Price', group: 'Product' },
				{ name: 'tag', label: 'Tag', group: 'Selling' }
			]}
			initial={{ title: '', note: '', sku: '', price: '', tag: '' }}
			side={['Selling']}
			tabbed={{
				main: [
					{
						id: 'description',
						label: 'Description',
						groups: ['Description'],
						content: mainContent
					}
				],
				side: [
					{ id: 'product', label: 'Product', groups: ['Product'] },
					{ id: 'selling', label: 'Selling', groups: ['Selling'] }
				]
			}}
			submit={async () => {}}
			errorText={() => 'Could not save'}
			labels={{
				save: 'Save',
				saving: 'Saving',
				saved: 'Saved',
				cancel: 'Cancel',
				richText: {
					bold: 'Bold',
					italic: 'Italic',
					heading: 'Heading',
					bullets: 'Bullets',
					numbers: 'Numbers',
					link: 'Link',
					address: 'Link address',
					apply: 'Apply',
					unlink: 'Remove link'
				}
			}}
		/>
	</div>
</div>
