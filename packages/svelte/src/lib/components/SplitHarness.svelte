<script lang="ts">
	import Split from './Split.svelte';

	const { width }: { width: string } = $props();
</script>

{#snippet main()}<p data-part="main">Main</p>{/snippet}
{#snippet side()}<p data-part="side">Side</p>{/snippet}

<div style:width>
	<Split aside={side}>{@render main()}</Split>
</div>
