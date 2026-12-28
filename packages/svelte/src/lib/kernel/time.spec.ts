import { afterEach, describe, expect, it } from 'vitest';
import {
	dayInZone,
	formatDate,
	formatDateTime,
	setTimeZone,
	timeZone,
	zonedDayToUtc
} from './time.svelte';

afterEach(() => setTimeZone(''));

describe('time zone', () => {
	it('shows a UTC moment in the chosen zone', () => {
		setTimeZone('Asia/Tokyo');
		expect(formatDateTime('2026-12-21T20:30:00Z', 'en-GB')).toContain('22 Dec 2026');
		setTimeZone('America/New_York');
		expect(formatDateTime('2026-12-21T20:30:00Z', 'en-GB')).toContain('21 Dec 2026');
	});

	it('never shifts a plain calendar day', () => {
		setTimeZone('Pacific/Kiritimati');
		expect(formatDate('2026-12-21', 'en-GB')).toBe('21 Dec 2026');
		setTimeZone('Pacific/Pago_Pago');
		expect(formatDate('2026-12-21', 'en-GB')).toBe('21 Dec 2026');
	});

	it('gives the day a moment falls on in the zone, and back', () => {
		setTimeZone('Europe/Istanbul');
		expect(dayInZone('2026-12-21T22:30:00Z')).toBe('2026-12-22');
		expect(zonedDayToUtc('2026-12-22')).toBe('2026-12-21T21:00:00Z');
		expect(zonedDayToUtc('2026-12-22', true)).toBe('2026-12-22T20:59:59Z');
	});

	it('handles daylight saving on the day', () => {
		setTimeZone('America/New_York');
		expect(zonedDayToUtc('2026-07-01')).toBe('2026-07-01T04:00:00Z');
		expect(zonedDayToUtc('2026-12-01')).toBe('2026-12-01T05:00:00Z');
	});

	it('ignores an unknown zone and empty values', () => {
		setTimeZone('Not/AZone');
		expect(timeZone()).not.toBe('Not/AZone');
		expect(formatDateTime(null)).toBe('-');
		expect(formatDate('garbage')).toBe('-');
	});
});
