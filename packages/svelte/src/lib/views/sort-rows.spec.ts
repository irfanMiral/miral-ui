import { describe, expect, it } from 'vitest';
import { nextSort, parseSort, sortRows } from './sort-rows';
import type { Column } from './types';

interface Row {
	name: string;
	price: number;
}
const cell = undefined as never;
const columns: Column<Row>[] = [
	{ id: 'name', header: 'Name', cell, sort: (row) => row.name },
	{ id: 'price', header: 'Price', cell, sort: (row) => row.price },
	{ id: 'note', header: 'Note', cell }
];
const rows: Row[] = [
	{ name: 'Table 10', price: 9 },
	{ name: 'Table 2', price: 100 }
];
const press = (param: string, id: string, add = false) => nextSort(parseSort(param), id, add);
const names = (param: string) => sortRows(rows, columns, parseSort(param)).map((row) => row.name);

describe('sorting a list', () => {
	it('orders numbers by size and names by the number inside them', () => {
		expect(names('price')).toEqual(['Table 10', 'Table 2']);
		expect(names('-price')).toEqual(['Table 2', 'Table 10']);
		expect(names('name')).toEqual(['Table 2', 'Table 10']);
	});

	it('leaves the order alone without a sort, or for a column that has none', () => {
		expect(names('')).toEqual(['Table 10', 'Table 2']);
		expect(names('note')).toEqual(['Table 10', 'Table 2']);
	});

	it('goes up, down and back to no sort', () => {
		expect(press('', 'price')).toBe('price');
		expect(press('price', 'price')).toBe('-price');
		expect(press('-price', 'price')).toBe('');
		expect(press('-price', 'name')).toBe('name');
	});

	it('orders equal rows by the next column', () => {
		const same = [...rows, { name: 'Table 1', price: 9 }];
		const sorted = (param: string) =>
			sortRows(same, columns, parseSort(param)).map((row) => row.name);
		expect(sorted('price,name')).toEqual(['Table 1', 'Table 10', 'Table 2']);
		expect(sorted('price,-name')).toEqual(['Table 10', 'Table 1', 'Table 2']);
	});

	it('adds a column, turns it in its rank and takes it out again', () => {
		expect(press('-price', 'name', true)).toBe('-price,name');
		expect(press('price,name', 'price', true)).toBe('-price,name');
		expect(press('-price,name', 'price', true)).toBe('name');
	});

	it('goes back to one column by a plain press', () => {
		expect(press('price,name', 'name')).toBe('-name');
	});
});
