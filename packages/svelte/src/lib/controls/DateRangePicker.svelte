<script lang="ts">
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import {
		DatePicker as Root,
		DatePickerInput,
		DatePickerPreset,
		DatePickerTrigger
	} from '@ui-sdk/svelte/date-picker';
	import { MediaQuery } from 'svelte/reactivity';
	import { chosenPeriod, type DayRange } from '../utils/days';
	import CalendarPopup from './CalendarPopup.svelte';
	import type { DatePreset, RangeLabels } from './date-types';

	interface Props {
		/** First and last day, both included. */
		value?: DayRange | null;
		labels: RangeLabels;
		/** Periods one press away, beside the field: today, this week. See `periodsOf`. */
		presets?: DatePreset[];
		min?: string;
		max?: string;
		disabled?: boolean;
		onValueChange?: (value: DayRange | null) => void;
	}

	let { value = $bindable(null), labels, presets = [], onValueChange, ...rest }: Props = $props();
	let field = $state<HTMLElement>();
	const wide = new MediaQuery('min-width: 48rem', true);
	const months = $derived(wide.current ? 2 : 1);
	let pressed = $state<string>();
	const chosen = $derived(chosenPeriod(presets, value, pressed));
</script>

<!-- A period, typed, picked in the calendar or chosen from the presets. -->
<Root
	{...rest}
	mode="range"
	{months}
	{value}
	onValueChange={(next) => {
		value = Array.isArray(next) ? [next[0], next[1]] : null;
		onValueChange?.(value);
	}}
>
	<div class="miral-datefield" bind:this={field}>
		<DatePickerInput aria-label={labels.from} />
		<span aria-hidden="true">–</span>
		<DatePickerInput end aria-label={labels.to} />
		<DatePickerTrigger aria-label={labels.open}>
			<CalendarIcon class="size-4" aria-hidden="true" />
		</DatePickerTrigger>
	</div>
	{#if presets.length > 0}
		<div class="miral-presets">
			{#each presets as preset (preset.id)}
				<DatePickerPreset
					value={preset.value}
					data-chosen={preset.id === chosen ? '' : undefined}
					onclick={() => (pressed = preset.id)}
				>
					{preset.label}
				</DatePickerPreset>
			{/each}
		</div>
	{/if}
	<CalendarPopup {labels} {months} anchor={field} />
</Root>
