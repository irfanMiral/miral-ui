<script lang="ts">
	import { useAsyncOptions } from '@ui-sdk/svelte/async-options';
	import {
		Combobox as Root,
		ComboboxContent,
		ComboboxEmpty,
		ComboboxInput,
		ComboboxItem,
		ComboboxList
	} from '@ui-sdk/svelte/combobox';
	import { SvelteMap } from 'svelte/reactivity';
	import type { LookupOption, LookupSource } from './lookup-types';

	/** A Combobox that asks the server while typing, for customers, products and other long lists. */
	interface Props {
		source: LookupSource;
		value?: string;
		placeholder?: string;
		name?: string;
		disabled?: boolean;
		required?: boolean;
		class?: string;
		'aria-label'?: string;
		/** A last entry that is no match, like "New customer". It gets what was typed. */
		extra?: { label: (typed: string) => string; onpick: (typed: string) => void };
		/** The value is the text itself: what is typed stays when nothing is chosen, and a choice puts
		 *  its label there. `source.name` is not asked. */
		free?: boolean;
		/** `option` is what was chosen, or nothing when the field was emptied or, with `free`, typed in. */
		onValueChange?: (value: string, option?: LookupOption) => void;
	}

	let {
		source,
		value = $bindable(''),
		placeholder,
		name,
		disabled,
		required,
		class: className,
		'aria-label': ariaLabel,
		extra,
		free = false,
		onValueChange
	}: Props = $props();

	const found = useAsyncOptions<LookupOption>((query, { signal }) => source.search(query, signal), {
		debounce: 200
	});

	const EXTRA = '__extra__';
	const names = new SvelteMap<string, string>();
	$effect(() => {
		const asked = value;
		if (free || asked === '' || names.has(asked)) return;
		const name = source.name(asked);
		if (typeof name === 'string') return void names.set(asked, name);
		void name.then(
			(label) => names.set(asked, label),
			() => undefined
		);
	});

	// The text in the field is ours to set, because a name can arrive after the value it belongs to.
	const label = $derived(free ? value : (names.get(value) ?? ''));
	let typed = $state<string>();
</script>

<Root
	{name}
	{disabled}
	{required}
	value={value === '' ? null : value}
	items={found.state.items}
	filter={false}
	status={found.state.status}
	autoHighlight={!free}
	allowCustomValue={free}
	itemToLabel={(item: unknown) =>
		typeof item === 'string'
			? free
				? item
				: (names.get(item) ?? '')
			: (item as LookupOption).label}
	query={typed ?? label}
	onQueryChange={(query, details) => {
		typed = details.reason === 'input-change' ? query : undefined;
		if (details.reason !== 'input-change') return;
		found.setQuery(query);
		if (free) {
			value = query;
			onValueChange?.(query);
		}
	}}
	onOpenChange={(open) => {
		if (open) found.setQuery(typed ?? '');
		else typed = undefined;
	}}
	onValueChange={(next: unknown, details) => {
		if (next === EXTRA) {
			details.cancel();
			return extra?.onpick(typed ?? '');
		}
		const picked = typeof next === 'string' ? next : '';
		const option = found.state.items.find((item) => item.value === picked);
		if (free) {
			const text = option?.label ?? picked;
			if (!option && text === value) return;
			value = text;
			return onValueChange?.(text, option);
		}
		if (option) names.set(picked, option.label);
		value = picked;
		onValueChange?.(picked, option);
	}}
>
	<ComboboxInput class={className} {placeholder} aria-label={ariaLabel} />
	<ComboboxContent>
		<ComboboxEmpty>
			{#snippet children(state)}
				{#if state.empty && !state.loading}{source.empty}{/if}
			{/snippet}
		</ComboboxEmpty>
		<ComboboxList>
			{#each found.state.items as item (item.value)}
				<ComboboxItem value={item.value} label={item.label} disabled={item.disabled}>
					<span class="miral-option">
						<span>{item.label}</span>
						{#if item.hint}<span data-hint>{item.hint}</span>{/if}
					</span>
					{#if item.end}<span data-end>{item.end}</span>{/if}
				</ComboboxItem>
			{/each}
			{#if extra}
				<ComboboxItem value={EXTRA} label={extra.label(typed ?? '')} data-extra>
					{extra.label(typed ?? '')}
				</ComboboxItem>
			{/if}
		</ComboboxList>
	</ComboboxContent>
</Root>
