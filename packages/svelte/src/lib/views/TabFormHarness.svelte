<script lang="ts">
	import { setViewHost } from '../kernel/view-host';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import TabHeader from './TabHeader.svelte';
	import { useTabForm } from './use-tab-form.svelte';

	interface Props {
		save: () => Promise<void>;
	}
	const { save }: Props = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);
	setViewHost({ tabId: 't1', active: true, visible: true, embedded: false, revision: 0 });

	let changed = $state(false);
	let result = $state('');
	useTabForm(() => ({
		name: 'Lines',
		dirty: () => changed,
		save,
		discard: () => (changed = false),
		errorText: (error) => (error as Error).message,
		labels: {
			save: 'Save',
			saving: 'Saving',
			cancel: 'Discard',
			keep: 'Keep editing',
			unsaved: 'Unsaved'
		}
	}));
</script>

<TabHeader title="Units" />
<button type="button" onclick={() => (changed = true)}>Change</button>
<button type="button" onclick={async () => (result = await workbench.forms.of('t1')!.save())}>
	Bar save
</button>
<p>result {result}</p>
