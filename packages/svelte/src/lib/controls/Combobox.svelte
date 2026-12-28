<script lang="ts">
	import {
		Combobox as Root,
		ComboboxContent,
		ComboboxInput,
		ComboboxItem,
		ComboboxList
	} from '@ui-sdk/svelte/combobox';
	import type { Option } from './Select.svelte';

	/** A Select you can type into, for long lists. Same props as Select. */
	interface Props {
		items: Option[];
		value?: string;
		placeholder?: string;
		name?: string;
		disabled?: boolean;
		class?: string;
		'aria-label'?: string;
		onValueChange?: (value: string) => void;
	}

	let {
		items,
		value = $bindable(''),
		placeholder,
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
	value={value === '' ? null : value}
	onValueChange={(next: unknown) => {
		const picked = typeof next === 'string' ? next : '';
		value = picked;
		onValueChange?.(picked);
	}}
>
	<ComboboxInput class={className} {placeholder} aria-label={ariaLabel} />
	<ComboboxContent>
		<ComboboxList>
			{#each items as item (item.value)}
				<ComboboxItem value={item.value} disabled={item.disabled}>{item.label}</ComboboxItem>
			{/each}
		</ComboboxList>
	</ComboboxContent>
</Root>
