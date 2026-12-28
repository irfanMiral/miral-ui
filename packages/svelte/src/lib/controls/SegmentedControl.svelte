<script lang="ts">
	import {
		SegmentedControl as Root,
		SegmentedControlIndicator,
		SegmentedControlItem
	} from '@ui-sdk/svelte/segmented-control';
	import type { Option } from './Select.svelte';

	interface Props {
		/** Two to five short choices. For more use a `Select`. */
		items: Option[];
		value?: string;
		disabled?: boolean;
		/** The choices share the whole width in equal parts. */
		fill?: boolean;
		'aria-label': string;
		onValueChange?: (value: string) => void;
	}

	let {
		items,
		value = $bindable(''),
		disabled,
		fill = false,
		'aria-label': label,
		onValueChange
	}: Props = $props();
</script>

<Root
	{disabled}
	class={fill ? 'w-full [&>button]:flex-1 [&>button]:justify-center' : undefined}
	aria-label={label}
	{value}
	onValueChange={(next) => {
		if (typeof next !== 'string') return;
		value = next;
		onValueChange?.(next);
	}}
>
	<SegmentedControlIndicator />
	{#each items as item (item.value)}
		<SegmentedControlItem value={item.value} disabled={item.disabled}>
			{item.label}
		</SegmentedControlItem>
	{/each}
</Root>
