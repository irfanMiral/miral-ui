import { describe, expect, it } from 'vitest';
import { filterText, manyOf, passes, rangeOf, rangeValue } from './filter-values';

describe('filter values', () => {
	it('hold several choices or a range', () => {
		expect(manyOf('a,b')).toEqual(['a', 'b']);
		expect(manyOf('')).toEqual([]);
		expect(rangeOf('2026-01-01..2026-01-31')).toEqual({ from: '2026-01-01', to: '2026-01-31' });
		expect(rangeOf('10..')).toEqual({ from: '10' });
		expect(rangeValue('', '5')).toBe('..5');
		expect(rangeValue()).toBe('');
	});

	it('ignore a range that makes no sense', () => {
		for (const text of ['x..y', '10', '1..2..3', '2026-1-1..']) expect(rangeOf(text)).toEqual({});
	});

	it('compare numbers as numbers and days as days, both ends included', () => {
		expect(passes('9..100', '10')).toBe(true);
		expect(passes('9..100', '101')).toBe(false);
		expect(passes('9..100', '')).toBe(false);
		expect(passes('2026-01-01..2026-01-31', '2026-01-31')).toBe(true);
		expect(passes('2026-01-01..2026-01-31', '2026-02-01')).toBe(false);
		expect(passes('a,b', 'b')).toBe(true);
		expect(passes('a,b', 'c')).toBe(false);
	});

	it('are said in words', () => {
		const items = [{ value: 'a', label: 'Active' }];
		expect(filterText({ name: 's', label: 'Status', kind: 'many', items }, 'a,z')).toBe(
			'Status: Active, z'
		);
		const price = { name: 'p', label: 'Price', kind: 'numbers' } as const;
		expect(filterText(price, '5..9')).toBe('Price: 5 – 9');
		expect(filterText(price, '5..')).toBe('Price ≥ 5');
		expect(filterText(price, 'junk')).toBe('');
	});
});
