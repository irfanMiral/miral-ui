<script lang="ts">
	import { setWorkbench, type Workbench } from '../kernel/workbench.svelte';
	import EditorArea from './EditorArea.svelte';

	const { workbench }: { workbench: Workbench } = $props();
	// svelte-ignore state_referenced_locally
	setWorkbench(workbench);
</script>

<EditorArea
	{workbench}
	loadError="Not loaded"
	crashLabels={{ message: 'Broken', retry: 'Again' }}
	dropLabel="Drop"
	resizeLabel="Resize"
>
	{#snippet strip()}{/snippet}
</EditorArea>
