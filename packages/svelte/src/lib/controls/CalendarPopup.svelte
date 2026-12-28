<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import {
		CalendarDay,
		CalendarGrid,
		CalendarHeading,
		CalendarNext,
		CalendarPrevious,
		CalendarWeekday,
		CalendarWeekdays,
		CalendarWeeks,
		DatePickerContent
	} from '@ui-sdk/svelte/date-picker';

	interface Props {
		labels: { previous: string; next: string };
		months?: number;
		/** The field it opens under. */
		anchor?: HTMLElement;
	}

	const { labels, months = 1, anchor }: Props = $props();
</script>

<!-- What a date picker opens: one month, or two for a period. -->
<DatePickerContent {anchor} align="start">
	<div class="flex items-center justify-between">
		<CalendarPrevious aria-label={labels.previous}>
			<ChevronLeftIcon class="size-4 rtl:rotate-180" aria-hidden="true" />
		</CalendarPrevious>
		<CalendarHeading />
		<CalendarNext aria-label={labels.next}>
			<ChevronRightIcon class="size-4 rtl:rotate-180" aria-hidden="true" />
		</CalendarNext>
	</div>
	<div class="flex items-start gap-6">
		{#each { length: months }, offset (offset)}
			<CalendarGrid {offset}>
				<CalendarWeekdays>
					{#snippet children(index)}<CalendarWeekday {index} />{/snippet}
				</CalendarWeekdays>
				<CalendarWeeks>
					{#snippet children(cell)}<CalendarDay value={cell.date} />{/snippet}
				</CalendarWeeks>
			</CalendarGrid>
		{/each}
	</div>
</DatePickerContent>
