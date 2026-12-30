<script lang="ts">
	import { setViewHost } from '../kernel/view-host';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import FormView from './FormView.svelte';
	import TabHeader from './TabHeader.svelte';

	interface Props {
		title?: string;
		/** The second form refuses to save. */
		fail?: boolean;
		/** A status word beside the title. */
		badge?: string;
		onsave?: (name: string) => void;
	}
	const { title = 'Orders', fail = false, badge, onsave }: Props = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);
	setViewHost({ tabId: 't1', active: true, visible: true, embedded: false, revision: 0 });

	const labels = {
		save: 'Save',
		saving: 'Saving',
		saved: 'Saved',
		cancel: 'Discard',
		apply: 'Apply',
		keep: 'Keep editing',
		unsaved: 'Unsaved changes'
	};
	let result = $state('');
</script>

{#snippet badges()}{#if badge}<span>{badge}</span>{/if}{/snippet}
<TabHeader
	{title}
	badge={badges}
	actions={[
		{ id: 'a', label: 'Print the document', run: () => {} },
		{ id: 'b', label: 'Send by e-mail', run: () => {} }
	]}
/>
<FormView
	tabId="t1"
	inline
	fields={[{ name: 'one', label: 'Alpha field', group: 'Alpha' }]}
	initial={{ one: '' }}
	submit={async () => onsave?.('Alpha')}
	errorText={String}
	{labels}
/>
<FormView
	tabId="t1"
	inline
	fields={[{ name: 'two', label: 'Beta field', group: 'Beta' }]}
	initial={{ two: '' }}
	submit={async () => {
		if (fail) throw new Error('refused');
		onsave?.('Beta');
	}}
	errorText={(error) => String(error).replace('Error: ', '')}
	{labels}
/>
<button type="button" onclick={async () => (result = await workbench.forms.of('t1')!.save())}>
	Bar save
</button>
<p>result {result}</p>
