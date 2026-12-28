<script lang="ts">
	import { Radio, RadioGroup as Root, RadioIndicator } from '@ui-sdk/svelte/radio';
	import type { Option } from './Select.svelte';

	interface Props {
		items: Option[];
		value?: string;
		name?: string;
		disabled?: boolean;
		class?: string;
		'aria-label'?: string;
		onValueChange?: (value: string) => void;
	}

	let {
		items,
		value = $bindable(''),
		name,
		disabled,
		class: className,
		'aria-label': ariaLabel,
		onValueChange
	}: Props = $props();
</script>

<Root
	{name}
	{disabled}
	class={className}
	aria-label={ariaLabel}
	{value}
	onValueChange={(next) => {
		if (typeof next !== 'string') return;
		value = next;
		onValueChange?.(next);
	}}
>
	{#each items as item (item.value)}
		<label class="miral-choice">
			<Radio value={item.value} disabled={item.disabled}><RadioIndicator /></Radio>
			{item.label}
		</label>
	{/each}
</Root>
