import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';
import type { ListFilter, ListQuery } from './types';

const filters: ListFilter[] = [
	{ name: 'city', label: 'City', more: true, items: [{ value: 'izm', label: 'İzmir' }] },
	{
		name: 'plan',
		label: 'Plan',
		kind: 'many',
		items: ['Basic', 'Pro'].map((label) => ({ value: label.toLowerCase(), label }))
	},
	{ name: 'price', label: 'Price', kind: 'numbers' },
	{ name: 'since', label: 'Since', kind: 'dates' },
	{ name: 'late', label: 'Overdue', kind: 'yes' }
];
const rows = [{ id: '1', name: 'One' }];
const open = () => page.getByRole('button', { name: 'Filter', exact: false }).first().click();

describe('the filter panel of a ListView', () => {
	it('puts each choice in the address', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, filters, navigated, query: 'plan=basic' });
		await open();
		await page.getByRole('checkbox', { name: 'Pro' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?plan=basic%2Cpro');
		await page.getByRole('checkbox', { name: 'Overdue' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?plan=basic&late=1');
		await page.getByRole('textbox', { name: 'Price, From' }).fill('2,5');
		await userEvent.keyboard('{Tab}');
		expect(navigated).toHaveBeenLastCalledWith('/things?plan=basic&price=2.5..');
	});

	it('stays open while a choice list inside it is used', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, filters, navigated });
		await open();
		await page.getByRole('combobox', { name: 'City' }).click();
		await page.getByRole('option', { name: 'İzmir' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?city=izm');
		await expect.element(page.getByRole('checkbox', { name: 'Overdue' })).toBeVisible();
	});

	it('searches for one of too many, and names it in its chip', async () => {
		const navigated = vi.fn();
		const source = {
			search: async () => [{ value: '7', label: 'Ayla' }],
			name: async () => 'Berk',
			empty: 'Nobody'
		};
		const who: ListFilter[] = [{ name: 'who', label: 'Customer', kind: 'lookup', source }];
		await render(ListHarness, { rows, filters: who, navigated, query: 'who=2' });
		await expect.element(page.getByText('Customer: Berk')).toBeVisible();
		await open();
		await page.getByRole('combobox', { name: 'Customer' }).click();
		await page.getByRole('option', { name: 'Ayla' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?who=7');
	});

	it('hands the values to load, and says them in chips that take them off', async () => {
		const navigated = vi.fn();
		const onload = vi.fn<(query: ListQuery) => void>();
		const query = 'city=izm&since=2026-01-01..2026-01-31&late=1';
		await render(ListHarness, { rows, filters, navigated, onload, query });
		expect(onload.mock.lastCall?.[0].filters).toEqual({
			city: 'izm',
			plan: '',
			price: '',
			since: '2026-01-01..2026-01-31',
			late: '1'
		});
		await expect.element(page.getByText('City: İzmir')).toBeVisible();
		await page.getByRole('button', { name: 'Remove City: İzmir' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?since=2026-01-01..2026-01-31&late=1');
		await page.getByRole('button', { name: 'Clear all' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things');
	});
});
