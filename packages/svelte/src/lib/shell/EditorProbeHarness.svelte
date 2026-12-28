<!-- A page for the tests: counts how often it is mounted and names its tab once it knows more. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { ViewProps } from '../kernel/views';
	import { getWorkbench } from '../kernel/workbench.svelte';

	const { tabId }: ViewProps = $props();
	const workbench = getWorkbench();
	let name = $state('loading');
	onMount(() => {
		document.body.dataset.mounts = String(Number(document.body.dataset.mounts ?? 0) + 1);
		setTimeout(() => (name = 'Order 1'), 10);
	});
	$effect(() => workbench.tabs.retitle(tabId, name));
</script>

<input aria-label="Note" />
