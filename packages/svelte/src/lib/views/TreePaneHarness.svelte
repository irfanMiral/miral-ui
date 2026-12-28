<script lang="ts">
	import TreePane from './TreePane.svelte';

	const {
		onopen,
		empty,
		top = 0,
		many = false
	}: { onopen: (id: string) => void; empty?: string; top?: number; many?: boolean } = $props();
	let search = $state('');
	let expanded = $state<string[]>(['all']);
	const rows = $derived(
		Array.from({ length: many ? 60 : 1 }, (_, at) => ({ id: `r${at}`, label: `Row ${at}` }))
	);
</script>

<div data-testid="pane" style="display:flex;flex-direction:column;height:300px">
	<TreePane
		label="Things"
		searchLabel="Search things"
		bind:search
		bind:expanded
		{onopen}
		{empty}
		{top}
		items={[{ id: 'all', label: 'All', children: [{ id: 'lamp', label: 'Lamp' }, ...rows] }]}
	/>
</div>
<p>Typed: {search}</p>
