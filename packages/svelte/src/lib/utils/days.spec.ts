import { describe, expect, it } from 'vitest';
import { addDays, chosenPeriod, dayCount, daysOf, periodsOf, previousRange } from './days';

describe('days', () => {
	it('steps over months, years and leap days', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
	});

	it('counts both ends and lists every day between', () => {
		expect(dayCount(['2026-12-23', '2026-12-23'])).toBe(1);
		expect(daysOf(['2026-12-30', '2027-01-01'])).toEqual([
			'2026-12-30',
			'2026-12-31',
			'2027-01-01'
		]);
	});

	it('compares with the same number of days right before', () => {
		expect(previousRange(['2026-12-21', '2026-12-23'])).toEqual(['2026-12-18', '2026-12-20']);
	});

	it('starts a week on Monday, also on a Sunday', () => {
		expect(periodsOf('2026-12-23').week).toEqual(['2026-12-21', '2026-12-23']);
		expect(periodsOf('2026-12-27').week).toEqual(['2026-12-21', '2026-12-27']);
		expect(periodsOf('2026-12-23').month).toEqual(['2026-12-01', '2026-12-23']);
		expect(periodsOf('2026-12-23').last7).toEqual(['2026-12-17', '2026-12-23']);
	});
});

describe('chosenPeriod', () => {
	const p = periodsOf('2026-12-28');
	const list = [
		{ id: 'today', value: p.today },
		{ id: 'week', value: p.week },
		{ id: 'month', value: p.month }
	];
	it('marks the shortest of equal periods after a fresh load, on a Monday', () => {
		expect(chosenPeriod(list, p.today)).toBe('today');
	});
	it('marks the one that was pressed while its days still match', () => {
		expect(chosenPeriod(list, p.today, 'week')).toBe('week');
		expect(chosenPeriod(list, p.month, 'week')).toBe('month');
	});
	it('marks nothing for days that no period has', () => {
		expect(chosenPeriod(list, ['2026-12-01', '2026-12-02'])).toBeUndefined();
	});
});
