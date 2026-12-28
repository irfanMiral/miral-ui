import { describe, expect, it } from 'vitest';
import { fitColumns } from './fit-columns';

const columns = [
	{ id: 'name', header: 'Name', width: 'minmax(8rem, 2fr)' },
	{ id: 'total', header: 'Total', width: '6rem' },
	{ id: 'note', header: 'Note' },
	{ id: 'state', header: 'State', width: '7rem', minWidth: '5rem' }
];
const ids = (room: number) => fitColumns(columns, room).map((column) => column.id);

describe('fitColumns', () => {
	it('keeps the columns there is room for, in their order', () => {
		expect(ids(30)).toEqual(['name', 'total', 'note', 'state']);
		expect(ids(22)).toEqual(['name', 'total', 'note']);
		expect(ids(15)).toEqual(['name', 'total']);
	});

	it('counts a long column name', () => {
		const long = [columns[0], { ...columns[1], header: 'Still with the customer' }];
		expect(fitColumns(long, 16)).toHaveLength(1);
	});

	it('lets secondary columns go first and keeps the ones marked keep', () => {
		const ranked = [
			{ id: 'name', header: 'Name', width: '8rem' },
			{ id: 'channel', header: 'Channel', width: '6rem', secondary: true },
			{ id: 'products', header: 'Products', width: '6rem' },
			{ id: 'total', header: 'Total', width: '6rem', keep: true },
			{ id: 'state', header: 'State', width: '6rem', keep: true }
		];
		const left = (room: number) => fitColumns(ranked, room).map((column) => column.id);
		expect(left(40)).toEqual(['name', 'channel', 'products', 'total', 'state']);
		expect(left(26)).toEqual(['name', 'products', 'total', 'state']);
		expect(left(20)).toEqual(['name', 'total', 'state']);
		expect(left(5)).toEqual(['name', 'total', 'state']);
	});

	it('lets a column that is both secondary and kept go, but last, before a table scrolls', () => {
		const list = [
			{ id: 'name', header: 'Name', width: '8rem' },
			{ id: 'channel', header: 'Channel', width: '6rem', secondary: true },
			{ id: 'when', header: 'Created', width: '6rem', secondary: true, keep: true },
			{ id: 'total', header: 'Total', width: '6rem', keep: true }
		];
		const left = (room: number) => fitColumns(list, room, false).map((column) => column.id);
		expect(left(20)).toEqual(['name', 'when', 'total']);
		expect(left(15)).toEqual(['name', 'total']);
	});

	it('never leaves a row without its name', () => {
		expect(ids(3)).toEqual(['name']);
	});

	it('uses the short form of a column before any column leaves', () => {
		const dated = [
			{ id: 'name', header: 'Name', width: '6rem' },
			{ id: 'when', header: 'Created', width: '11rem', short: { width: '5rem', cell: 'short' } },
			{ id: 'who', header: 'Customer', width: '6rem', keep: true }
		];
		const fit = fitColumns(dated, 17);
		expect(fit.map((column) => column.id)).toEqual(['name', 'when', 'who']);
		expect(fit[1].width).toBe('5rem');
		expect(fitColumns(dated, 30)[1].width).toBe('11rem');
	});

	it('gives a column of a fixed size only what it needs', () => {
		const [, state] = fitColumns(
			[columns[0], { ...columns[3], width: '13rem', minWidth: '8rem' }],
			40
		);
		expect(state.width).toBe('8rem');
	});
});
