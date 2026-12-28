<script lang="ts">
	import ViewHost from '../kernel/ViewHost.svelte';
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import RecordLoading from './RecordLoading.svelte';

	const workbench = new Workbench('loading-test', () => {}, false);
	setWorkbench(workbench);
	workbench.open('/orders/1', 'ORD-1');
	const tabId = workbench.tabs.active?.id ?? '';
</script>

<ViewHost {tabId} active><RecordLoading /></ViewHost>
