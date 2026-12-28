/** A calendar day as `YYYY-MM-DD`. It has no zone, so all arithmetic is done in UTC. */
export type Day = string;
/** First and last day, both included. */
export type DayRange = [from: Day, to: Day];

const MS = 86_400_000;
const at = (day: Day) => Date.parse(`${day}T00:00:00Z`);
const dayOf = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export const addDays = (day: Day, days: number): Day => dayOf(at(day) + days * MS);

/** How many days a range covers, both ends included. */
export const dayCount = ([from, to]: DayRange): number => Math.round((at(to) - at(from)) / MS) + 1;

/** Every day of a range, so a chart also shows the days on which nothing happened. */
export const daysOf = (range: DayRange): Day[] =>
	Array.from({ length: Math.max(0, dayCount(range)) }, (_, i) => addDays(range[0], i));

/** The same number of days, right before the range: what a figure is compared with. */
export function previousRange(range: DayRange): DayRange {
	return [addDays(range[0], -dayCount(range)), addDays(range[0], -1)];
}

export type PeriodName = 'today' | 'yesterday' | 'week' | 'month' | 'last7' | 'last30';

/** The periods people ask for, up to and including `today`. A week starts on Monday. */
export function periodsOf(today: Day): Record<PeriodName, DayRange> {
	const yesterday = addDays(today, -1);
	const sinceMonday = (new Date(at(today)).getUTCDay() + 6) % 7;
	return {
		today: [today, today],
		yesterday: [yesterday, yesterday],
		week: [addDays(today, -sinceMonday), today],
		month: [`${today.slice(0, 8)}01`, today],
		last7: [addDays(today, -6), today],
		last30: [addDays(today, -29), today]
	};
}

/** Which of several equal periods is marked: the one pressed, else the shortest (of equal length, the first listed). A Monday makes
 *  "today" and "this week" the same days, and only one of them can be the choice. */
export function chosenPeriod<P extends { id: string; value: DayRange }>(
	periods: readonly P[],
	value: DayRange | null,
	pressed?: string
): string | undefined {
	if (!value) return undefined;
	const equal = periods.filter((p) => p.value[0] === value[0] && p.value[1] === value[1]);
	return (
		equal.find((p) => p.id === pressed) ??
		equal.reduce<P | undefined>(
			(best, p) => (!best || dayCount(p.value) < dayCount(best.value) ? p : best),
			undefined
		)
	)?.id;
}
