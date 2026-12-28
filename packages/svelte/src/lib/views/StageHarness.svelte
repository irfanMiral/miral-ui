<script lang="ts">
	import StageView from './StageView.svelte';

	const { onmessage }: { onmessage: (data: unknown) => void } = $props();
	let view = $state<StageView>();
</script>

<div style="width: 700px; height: 600px">
	<StageView
		bind:this={view}
		{onmessage}
		title="Store"
		src="/"
		stageLabel="The store"
		sizesLabel="Screen"
		sizes={[
			{ value: 'desktop', label: 'Desktop', width: 1400 },
			{ value: 'phone', label: 'Phone', width: 390 }
		]}
	>
		{#snippet side()}<button onclick={() => view?.post('refresh')}>Refresh</button>{/snippet}
	</StageView>
</div>
