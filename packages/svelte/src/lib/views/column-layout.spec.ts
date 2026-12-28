import { describe, expect, it } from 'vitest';
import { arrange, moveColumn, neighbour, PLAIN, togglePin } from './column-layout';

const columns = ['name', 'city', 'plan', 'price'].map((id) => ({ id }));
const ids = (layout = PLAIN, all = columns) =>
	arrange(all, layout)
		.map((column) => column.id)
		.join(' ');

describe('column layout', () => {
	it('keeps the order of the list until something is moved', () => {
		expect(ids()).toBe('name city plan price');
	});

	it('moves a column before or after another', () => {
		expect(ids(moveColumn(columns, PLAIN, 'price', 'city', 'before'))).toBe('name price city plan');
		expect(ids(moveColumn(columns, PLAIN, 'name', 'plan', 'after'))).toBe('city plan name price');
	});

	it('puts pinned columns first, and unpinning brings one back to its place', () => {
		const pinned = togglePin(PLAIN, 'plan');
		expect(ids(pinned)).toBe('plan name city price');
		expect(ids(togglePin(pinned, 'plan'))).toBe('name city plan price');
	});

	it('pins what is moved beside a pinned column, and frees what is moved away', () => {
		const pinned = moveColumn(columns, togglePin(PLAIN, 'name'), 'price', 'name', 'after');
		expect(pinned.pinned).toEqual(['name', 'price']);
		expect(ids(pinned)).toBe('name price city plan');
		expect(moveColumn(columns, pinned, 'price', 'plan', 'after').pinned).toEqual(['name']);
	});

	it('has no neighbour across the edge of the pinned ones', () => {
		const pinned = togglePin(PLAIN, 'name');
		const shown = arrange(columns, pinned);
		expect(neighbour(shown, pinned, 'city', 'before')).toBeUndefined();
		expect(neighbour(shown, pinned, 'city', 'after')).toBe('plan');
		expect(neighbour(shown, pinned, 'price', 'after')).toBeUndefined();
	});

	it('places a column the saved order does not know, and forgets one that is gone', () => {
		const saved = { order: ['price', 'gone', 'name', 'plan'], pinned: ['gone'] };
		expect(ids(saved)).toBe('price name city plan');
	});
});
