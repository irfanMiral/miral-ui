<script lang="ts">
	import Checkbox from '../controls/Checkbox.svelte';
	import Combobox from '../controls/Combobox.svelte';
	import DateRangePicker from '../controls/DateRangePicker.svelte';
	import Input from '../controls/Input.svelte';
	import Lookup from '../controls/Lookup.svelte';
	import Select from '../controls/Select.svelte';
	import { manyOf, rangeOf, rangeValue } from './filter-values';
	import type { FilterLabels, ListFilter } from './types';

	interface Props {
		filter: ListFilter;
		value: string;
		labels: FilterLabels;
		onchange: (value: string) => void;
	}
	const { filter, value, labels, onchange }: Props = $props();

	// More than fit on a phone's screen are searched, not scrolled.
	const LONG = 10;
	const range = $derived(rangeOf(value));

	function toggle(one: string, on: boolean) {
		const now = manyOf(value).filter((other) => other !== one);
		onchange((on ? [...now, one] : now).join(','));
	}
	const typed = (event: Event) =>
		(event.currentTarget as HTMLInputElement).value.trim().replace(',', '.');
</script>

{#if filter.kind === 'yes'}
	<Checkbox
		label={filter.label}
		checked={value !== ''}
		onCheckedChange={(on) => onchange(on ? '1' : '')}
	/>
{:else}
	<fieldset class="miral-filterfield">
		<legend>{filter.label}</legend>
		{#if filter.kind === 'dates'}
			<DateRangePicker
				labels={labels.range}
				presets={filter.presets}
				value={range.from && range.to ? [range.from, range.to] : null}
				onValueChange={(days) => onchange(days ? rangeValue(...days) : '')}
			/>
		{:else if filter.kind === 'numbers'}
			<div class="miral-filterpair">
				<Input
					inputmode="decimal"
					value={range.from ?? ''}
					placeholder={labels.range.from}
					aria-label={`${filter.label}, ${labels.range.from}`}
					onchange={(event: Event) => onchange(rangeValue(typed(event), range.to))}
				/>
				<span aria-hidden="true">–</span>
				<Input
					inputmode="decimal"
					value={range.to ?? ''}
					placeholder={labels.range.to}
					aria-label={`${filter.label}, ${labels.range.to}`}
					onchange={(event: Event) => onchange(rangeValue(range.from, typed(event)))}
				/>
			</div>
		{:else if filter.kind === 'lookup'}
			<Lookup
				source={filter.source}
				{value}
				placeholder={labels.any}
				aria-label={filter.label}
				onValueChange={(next) => onchange(next)}
			/>
		{:else if filter.kind === 'many'}
			<div class="miral-filterchoices">
				{#each filter.items as item (item.value)}
					<Checkbox
						label={item.label}
						checked={manyOf(value).includes(item.value)}
						onCheckedChange={(on) => toggle(item.value, on)}
					/>
				{/each}
			</div>
		{:else}
			{const items = $derived(filter.items.filter((item) => item.value !== ''))}
			{const any = $derived(filter.items.find((item) => item.value === '')?.label ?? labels.any)}
			{#if items.length > LONG}
				<Combobox
					{items}
					{value}
					placeholder={any}
					aria-label={filter.label}
					onValueChange={onchange}
				/>
			{:else}
				<Select
					{items}
					{value}
					clearLabel={any}
					aria-label={filter.label}
					onValueChange={onchange}
				/>
			{/if}
		{/if}
	</fieldset>
{/if}
