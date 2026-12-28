<script module lang="ts">
	export interface Option {
		value: string;
		label: string;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import {
		Select as Root,
		SelectContent,
		SelectItem,
		SelectTrigger,
		SelectValue
	} from '@ui-sdk/svelte/select';

	const NONE = '__none__';

	interface Props {
		items: Option[];
		value?: string;
		placeholder?: string;
		/** Adds a first entry that sets the value back to an empty string. */
		clearLabel?: string;
		name?: string;
		disabled?: boolean;
		class?: string;
		'aria-label'?: string;
		onValueChange?: (value: string) => void;
	}

	let {
		items: given,
		value = $bindable(''),
		placeholder,
		clearLabel,
		name,
		disabled,
		class: className,
		'aria-label': ariaLabel,
		onValueChange
	}: Props = $props();

	// The select behind this one reads an empty value as nothing chosen, and would show no words.
	const items = $derived([
		...(clearLabel && !given.some((one) => one.value === '')
			? [{ value: NONE, label: clearLabel }]
			: []),
		...given.map((one) => (one.value === '' ? { ...one, value: NONE } : one))
	]);
	const shown = $derived(
		value === '' ? (items.some((one) => one.value === NONE) ? NONE : null) : value
	);
</script>

<Root
	{items}
	{name}
	{disabled}
	{placeholder}
	value={shown}
	onValueChange={(picked) => {
		if (typeof picked !== 'string') return;
		const next = picked === NONE ? '' : picked;
		value = next;
		onValueChange?.(next);
	}}
>
	<SelectTrigger class={className} aria-label={ariaLabel}><SelectValue /></SelectTrigger>
	<SelectContent>
		{#each items as item (item.value)}
			<SelectItem value={item.value} disabled={item.disabled}>{item.label}</SelectItem>
		{/each}
	</SelectContent>
</Root>
