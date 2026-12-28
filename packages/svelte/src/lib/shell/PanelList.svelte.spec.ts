import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PanelList from './PanelList.svelte';

const groups = [
	{ id: 'on', label: 'Enabled', items: [{ id: 'orders', label: 'Orders', hint: 'Sell' }] },
	{ id: 'off', label: 'Disabled', items: [] }
];

describe('PanelList', () => {
	it('shows groups that have items, marks the open one and opens another', async () => {
		const onopen = vi.fn();
		await render(PanelList, {
			groups,
			active: 'orders',
			searchLabel: 'Search',
			empty: 'Nothing',
			onopen
		});
		await expect.element(page.getByRole('region', { name: 'Enabled' })).toBeVisible();
		await expect.element(page.getByRole('region', { name: 'Disabled' })).not.toBeInTheDocument();
		const row = page.getByRole('button', { name: 'Orders Sell' });
		await expect.element(row).toHaveAttribute('aria-current', 'page');
		await row.click();
		expect(onopen).toHaveBeenCalledWith('orders');
	});

	it('says so when nothing is left', async () => {
		await render(PanelList, { groups: [], searchLabel: 'Search', empty: 'Nothing', onopen() {} });
		await expect.element(page.getByText('Nothing')).toBeVisible();
	});
});
