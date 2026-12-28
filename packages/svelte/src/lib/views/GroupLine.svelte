<script lang="ts" generics="T">
	import { ChevronDownIcon } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { RowGroup } from './types';

	interface Props {
		group: RowGroup<T>;
		/** It holds the table's tab stop. */
		stop: boolean;
		line?: Snippet<[RowGroup<T>]>;
	}
	const { group, stop, line }: Props = $props();
</script>

<div
	role="row"
	class="miral-group"
	aria-level={1}
	aria-expanded={group.open}
	tabindex={stop ? 0 : -1}
>
	<div role="gridcell">
		<ChevronDownIcon class="size-4" aria-hidden="true" />
		{#if line}
			{@render line(group)}
		{:else}
			<strong>{group.name}</strong>
			{#if group.count !== undefined}<span>{group.count}</span>{/if}
		{/if}
	</div>
</div>
