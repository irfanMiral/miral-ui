import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LineGrid from './LineGrid.svelte';
import Lookup from './Lookup.svelte';

const people = [
	{ value: '1', label: 'Ayla', hint: '0555' },
	{ value: '2', label: 'Berk' },
	{ value: '3', label: 'Aylin' }
];
const source = () => ({
	search: vi.fn(async (query: string) =>
		people.filter((one) => one.label.toLowerCase().includes(query.toLowerCase()))
	),
	name: vi.fn(async (value: string) => people.find((one) => one.value === value)?.label ?? ''),
	empty: 'Nobody'
});
const field = () => page.getByRole('combobox', { name: 'Customer' });

describe('Lookup', () => {
	it('names the value a record was saved with, without searching', async () => {
		const from = source();
		await render(Lookup, { source: from, value: '2', 'aria-label': 'Customer' });
		await expect.element(field()).toHaveValue('Berk');
		expect(from.search).not.toHaveBeenCalled();
	});

	it('asks for what is typed and hands over the choice', async () => {
		const from = source();
		const onValueChange = vi.fn();
		await render(Lookup, { source: from, 'aria-label': 'Customer', onValueChange });
		await field().click();
		await userEvent.keyboard('ayl');
		await expect.element(page.getByRole('option', { name: 'Berk' })).not.toBeInTheDocument();
		await expect.element(page.getByRole('option', { name: /Aylin/ })).toBeVisible();
		await page.getByRole('option', { name: /Ayla/ }).click();
		await expect.element(field()).toHaveValue('Ayla');
		expect(onValueChange).toHaveBeenLastCalledWith('1', people[0]);
	});

	it('shows all choices again when opened with one chosen, and puts its name back on leaving', async () => {
		await render(Lookup, { source: source(), value: '2', 'aria-label': 'Customer' });
		await expect.element(field()).toHaveValue('Berk');
		await field().click();
		await expect.element(page.getByRole('option', { name: /Ayla/ })).toBeVisible();
		await userEvent.keyboard('x');
		await expect.element(page.getByText('Nobody')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await userEvent.tab();
		await expect.element(field()).toHaveValue('Berk');
	});

	it('keeps typed words that match nothing when it is free', async () => {
		const from = source();
		const onValueChange = vi.fn();
		await render(Lookup, { source: from, free: true, 'aria-label': 'Customer', onValueChange });
		await field().click();
		await userEvent.keyboard('Somebody else');
		await userEvent.tab();
		await expect.element(field()).toHaveValue('Somebody else');
		expect(onValueChange).toHaveBeenLastCalledWith('Somebody else');
		expect(from.name).not.toHaveBeenCalled();
	});

	it('puts the label of a choice in a free cell of a line grid', async () => {
		const onpick = vi.fn();
		const rows = [{ who: 'Old words' }];
		await render(LineGrid, {
			label: 'Lines',
			columns: [
				{
					key: 'who',
					label: 'Customer',
					width: '1fr',
					kind: 'lookup',
					free: true,
					source: source(),
					onpick
				}
			],
			rows,
			addLabel: 'Add',
			removeLabel: 'Remove',
			blank: () => ({ who: '' })
		});
		await expect.element(field()).toHaveValue('Old words');
		await userEvent.fill(field(), 'ber');
		await page.getByRole('option', { name: 'Berk' }).click();
		await expect.element(field()).toHaveValue('Berk');
		expect(onpick.mock.lastCall?.[1]).toEqual(people[1]);
		await userEvent.fill(field(), 'Berk, two hours');
		await userEvent.tab();
		await expect.element(field()).toHaveValue('Berk, two hours');
	});

	it('is a kind of cell in a line grid', async () => {
		const onpick = vi.fn();
		await render(LineGrid, {
			label: 'Lines',
			columns: [
				{ key: 'who', label: 'Customer', width: '1fr', kind: 'lookup', source: source(), onpick }
			],
			rows: [{ who: '' }],
			addLabel: 'Add',
			removeLabel: 'Remove',
			blank: () => ({ who: '' })
		});
		await field().click();
		await page.getByRole('option', { name: 'Berk' }).click();
		await expect.element(field()).toHaveValue('Berk');
		expect(onpick).toHaveBeenLastCalledWith({ who: '2' }, people[1]);
	});
});
