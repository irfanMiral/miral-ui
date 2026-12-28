<script lang="ts">
	import { Text, getWorkbench } from '../lib';
	import { entries } from './log.svelte';

	const panel = getWorkbench().panel;
	const lines = $derived(
		[...entries.shown].filter((line) =>
			line.toLowerCase().includes(panel.filter.trim().toLowerCase())
		)
	);
</script>

<ul class="m-0 list-none p-2">
	{#each lines as line (line)}
		<li><Text>{line}</Text></li>
	{/each}
</ul>
