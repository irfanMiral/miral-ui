<script lang="ts">
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';
	import TabHeader from './TabHeader.svelte';

	const workbench = getWorkbench();
	const viewHost = getViewHost();
	const title = $derived(
		workbench.tabs.tabs.find((tab) => tab.id === viewHost?.tabId)?.title ?? ''
	);
</script>

<!-- A record that is on its way: its name at once, in the place RecordView puts it, and shapes for
     the rest only when it takes long enough to notice. -->
<div class="miral-record -m-4 flex flex-col md:-m-(--miral-pad)" aria-busy="true">
	<TabHeader {title} />
	<div class="miral-waiting flex flex-col gap-4 p-4 md:p-(--miral-pad)" aria-hidden="true">
		<span></span>
		<span></span>
		<span></span>
	</div>
</div>
