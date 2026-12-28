<script module lang="ts">
	/** A named size, or a size in millimetres for labels and tags. */
	export type Paper = 'a4' | 'a5' | 'receipt' | { width: number; height: number };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';

	const { paper = 'a4', children }: { paper?: Paper; children: Snippet } = $props();
	const host = getViewHost();
	const workbench = getWorkbench();
	const custom = $derived(typeof paper === 'object' ? paper : undefined);
	const name = $derived(
		typeof paper === 'object' ? `miral-${paper.width}x${paper.height}` : `miral-${paper}`
	);

	// A sheet in a tab behind another is not what File > Print prints.
	const live = $derived(host ? host.active : true);

	$effect(() => {
		const id = host?.tabId;
		if (!id) return;
		return workbench.prints.add(id);
	});

	/** Prints this sheet alone: on paper nothing of the window is left but the sheet. */
	export function print() {
		window.print();
	}
</script>

<div class="miral-sheet" data-print={live ? '' : undefined} style:page={name}>
	{@render children()}
</div>
{#if custom}
	<svelte:element this={'style'}>
		{`@page ${name} { size: ${custom.width}mm ${custom.height}mm; margin: 0 }`}
	</svelte:element>
{/if}
