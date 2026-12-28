import { describe, expect, it } from 'vitest';
import { ticksFor } from './scale';

describe('ticksFor', () => {
	it('gives round steps that hold every value', () => {
		expect(ticksFor([3, 87])).toEqual([0, 25, 50, 75, 100]);
		expect(ticksFor([1200, 7900])).toEqual([0, 2000, 4000, 6000, 8000]);
		expect(ticksFor([0.1, 0.3])).toEqual([0, 0.1, 0.2, 0.3]);
	});

	it('steps in whole numbers when the values are whole', () => {
		expect(ticksFor([0, 1])).toEqual([0, 1]);
		expect(ticksFor([2, 9])).toEqual([0, 5, 10]);
	});

	it('goes below zero for losses', () => {
		expect(ticksFor([-40, 60])).toEqual([-50, -25, 0, 25, 50, 75]);
	});

	it('still has an axis when there is nothing', () => {
		expect(ticksFor([])).toEqual([0, 1]);
		expect(ticksFor([0, 0])).toEqual([0, 1]);
	});
});
