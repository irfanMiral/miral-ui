<script module lang="ts">
	import type { Option } from './Select.svelte';

	/** Choices under one heading. In a `single` group a new pick replaces the last one. */
	export interface ChoiceGroup {
		/** Empty for choices that need no heading. */
		label: string;
		items: Option[];
		single?: boolean;
	}
</script>

<script lang="ts">
	import {
		Select as Root,
		SelectContent,
		SelectGroup,
		SelectGroupLabel,
		SelectItem,
		SelectTrigger,
		SelectValue
	} from '@ui-sdk/svelte/select';

	interface Props {
		groups: ChoiceGroup[];
		value?: string[];
		placeholder?: string;
		disabled?: boolean;
		class?: string;
		'aria-label'?: string;
		onValueChange?: (value: string[]) => void;
	}

	let {
		groups,
		value = $bindable([]),
		placeholder,
		disabled,
		class: className,
		'aria-label': ariaLabel,
		onValueChange
	}: Props = $props();

	const items = $derived(groups.map((group) => ({ type: 'group' as const, ...group })));

	/** A `single` group keeps only its newest pick. */
	function settle(picked: string[]): string[] {
		const added = picked.find((one) => !value.includes(one));
		const group = groups.find((one) => one.single && one.items.some((it) => it.value === added));
		if (!group) return picked;
		const others = new Set(group.items.map((one) => one.value));
		return picked.filter((one) => one === added || !others.has(one));
	}
</script>

<Root
	{items}
	{disabled}
	{placeholder}
	multiple
	{value}
	onValueChange={(picked) => {
		value = settle(picked as string[]);
		onValueChange?.(value);
	}}
>
	<SelectTrigger class={className} aria-label={ariaLabel}><SelectValue /></SelectTrigger>
	<SelectContent>
		{#each groups as group (group.label)}
			<SelectGroup>
				{#if group.label}<SelectGroupLabel>{group.label}</SelectGroupLabel>{/if}
				{#each group.items as item (item.value)}
					<SelectItem value={item.value} disabled={item.disabled}>{item.label}</SelectItem>
				{/each}
			</SelectGroup>
		{/each}
	</SelectContent>
</Root>
