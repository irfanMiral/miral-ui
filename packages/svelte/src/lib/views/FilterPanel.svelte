<script lang="ts">
	import { ListFilterIcon } from '@lucide/svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/svelte/popover';
	import FilterField from './FilterField.svelte';
	import type { FilterLabels, ListFilter } from './types';

	interface Props {
		filters: ListFilter[];
		/** The chosen value of each filter. */
		chosen: Record<string, string>;
		labels: FilterLabels;
		onchange: (next: Record<string, string>) => void;
	}
	const { filters, chosen, labels, onchange }: Props = $props();

	const set = $derived(filters.filter(({ name }) => chosen[name]).length);
	const none = $derived(Object.fromEntries(filters.map(({ name }) => [name, ''])));
</script>

<Popover>
	<PopoverTrigger data-variant="outline" class="miral-filterbutton">
		<ListFilterIcon aria-hidden="true" />
		<span class="max-md:sr-only">{labels.label}</span>
		{#if set > 0}<span class="miral-filtercount">{set}</span>{/if}
	</PopoverTrigger>
	<PopoverContent align="start" class="miral-filterpanel">
		<div class="miral-filterhead">
			<PopoverTitle>{labels.label}</PopoverTitle>
			<Button
				type="button"
				data-variant="ghost"
				disabled={set === 0}
				onclick={() => onchange(none)}
			>
				{labels.clear}
			</Button>
		</div>
		{#each filters as filter (filter.name)}
			<FilterField
				{filter}
				{labels}
				value={chosen[filter.name] ?? ''}
				onchange={(value) => onchange({ [filter.name]: value })}
			/>
		{/each}
	</PopoverContent>
</Popover>
