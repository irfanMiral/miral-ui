import { describe, expect, it } from 'vitest';
import { gatherRows, groupRows } from './group-rows';
import { parseSort } from './sort-rows';
import type { Column } from './types';

const rows = [
	{ name: 'c', size: 20 },
	{ name: 'a', size: 3 },
	{ name: 'b', size: 21 }
];
const cell = (() => {}) as unknown as Column<(typeof rows)[number]>['cell'];
const size: Column<(typeof rows)[number]> = {
	id: 'size',
	header: '',
	cell,
	sort: (row) => row.size,
	group: (row) => (row.size < 10 ? 'small' : 'large')
};
const groups = (sort: string, column = size) =>
	groupRows(rows, column, parseSort(sort))
		.map(({ id, rows }) => `${id}:${rows.map((row) => row.name).join('')}`)
		.join(' ');

describe('groupRows', () => {
	it('puts the groups in the order of their column and keeps the order inside', () => {
		expect(groups('')).toBe('small:a large:cb');
	});

	it('turns the groups around with the sort of their column', () => {
		expect(groups('name,-size')).toBe('large:cb small:a');
	});

	it('orders by the text when the column does not sort', () => {
		expect(groups('', { ...size, sort: undefined })).toBe('large:cb small:a');
	});
});

describe('gatherRows', () => {
	const gathered = (ids: string) =>
		gatherRows([...ids], (id) => (id === '-' ? null : id))
			.map(({ id, rows }) => `${id}:${rows.length}`)
			.join(' ');

	it('leaves rows without a group where they come', () => {
		expect(gathered('-aa--b-')).toBe('null:1 a:2 null:2 b:1 null:1');
	});

	it('has each group once', () => {
		expect(gathered('a-ab')).toBe('a:2 null:1 b:1');
	});
});
