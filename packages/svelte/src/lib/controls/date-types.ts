import type { DayRange } from '../utils/days';

/** The words of a calendar's icon buttons. Month and day names follow the page's language. */
export interface CalendarLabels {
	open: string;
	previous: string;
	next: string;
}

/** The same, and the names of a period's two fields. */
export interface RangeLabels extends CalendarLabels {
	from: string;
	to: string;
}

export interface DatePreset {
	id: string;
	label: string;
	value: DayRange;
}
