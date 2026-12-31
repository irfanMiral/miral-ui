<!-- Puts its content in the head of the record page it stands on, while it is shown. Outside a record
     page it is drawn in place. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getHeadSlot } from './head-tools.svelte';

	const { children }: { children: Snippet } = $props();
	const slot = getHeadSlot();

	$effect(() => {
		if (!slot) return;
		slot.content = children;
		return () => {
			if (slot.content === children) slot.content = undefined;
		};
	});
</script>

{#if !slot}{@render children()}{/if}
