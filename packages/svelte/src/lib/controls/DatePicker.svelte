<script lang="ts">
	import CalendarIcon from '@lucide/svelte/icons/calendar';
	import {
		DatePicker as Root,
		DatePickerInput,
		DatePickerTrigger
	} from '@ui-sdk/svelte/date-picker';
	import CalendarPopup from './CalendarPopup.svelte';
	import type { CalendarLabels } from './date-types';

	interface Props {
		/** `YYYY-MM-DD`, or empty. */
		value?: string;
		labels: CalendarLabels;
		min?: string;
		max?: string;
		name?: string;
		required?: boolean;
		disabled?: boolean;
		'aria-label'?: string;
		onValueChange?: (value: string) => void;
	}

	let {
		value = $bindable(''),
		labels,
		'aria-label': ariaLabel,
		onValueChange,
		...rest
	}: Props = $props();
	let field = $state<HTMLElement>();
</script>

<!-- A day, typed or picked. -->
<Root
	{...rest}
	value={value || null}
	onValueChange={(next) => {
		value = typeof next === 'string' ? next : '';
		onValueChange?.(value);
	}}
>
	<div class="miral-datefield" bind:this={field}>
		<DatePickerInput aria-label={ariaLabel} />
		<DatePickerTrigger aria-label={labels.open}>
			<CalendarIcon class="size-4" aria-hidden="true" />
		</DatePickerTrigger>
	</div>
	<CalendarPopup {labels} anchor={field} />
</Root>
