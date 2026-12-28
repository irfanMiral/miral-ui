<script lang="ts">
	import { untrack } from 'svelte';
	import { getChanges } from './view-host';

	const { onload }: { onload: () => void } = $props();
	const changes = getChanges();
	$effect(() => {
		void changes.revision;
		untrack(() => onload());
	});
</script>
