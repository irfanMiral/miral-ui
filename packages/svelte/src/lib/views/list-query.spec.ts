import { describe, expect, it } from 'vitest';
import { listUrl, localPage, pageNumber } from './list-query';

describe('pageNumber', () => {
	it('accepts positive integers and falls back to 1', () => {
		expect(pageNumber('3')).toBe(3);
		for (const bad of [null, '', '0', '-2', '1.5', 'abc']) expect(pageNumber(bad)).toBe(1);
	});
});

describe('listUrl', () => {
	it('keeps only filters that are set and pages after the first', () => {
		expect(listUrl('/customers', { q: 'acme', status: '' }, 2)).toBe('/customers?q=acme&page=2');
		expect(listUrl('/customers', { q: '', status: '' })).toBe('/customers');
	});
	it('encodes values', () => {
		expect(listUrl('/x', { q: 'a b&c' })).toBe('/x?q=a+b%26c');
	});
});

describe('localPage', () => {
	const rows = [
		{ id: '1', name: 'Basic', status: 'open' },
		{ id: '2', name: 'Pro', status: 'paid' },
		{ id: '3', name: 'Basic Plus', status: 'paid' }
	];
	const by = {
		text: (r: (typeof rows)[0]) => r.name,
		filters: { status: (r: (typeof rows)[0]) => r.status }
	};
	const q = { search: '', filters: {}, page: 1, limit: 2 };

	it('pages and counts everything that matches', () => {
		expect(localPage(rows, q, by)).toEqual({ items: rows.slice(0, 2), total: 3 });
		expect(localPage(rows, { ...q, page: 2 }, by).items).toEqual([rows[2]]);
	});

	it('searches case-insensitively and applies filters together', () => {
		expect(localPage(rows, { ...q, search: 'BASIC' }, by).total).toBe(2);
		expect(
			localPage(rows, { ...q, search: 'basic', filters: { status: 'paid' } }, by).items
		).toEqual([rows[2]]);
		expect(localPage(rows, { ...q, filters: { status: '' } }, by).total).toBe(3);
	});
});
