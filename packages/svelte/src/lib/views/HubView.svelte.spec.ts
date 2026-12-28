import { StoreIcon } from '@lucide/svelte';
import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import HubView from './HubView.svelte';

it('lists every page by area and finds one by what stands on it', async () => {
	const parts = [
		{ href: '/company', label: 'Company', words: ['Tax number'] },
		{ href: '/places', label: 'Places' }
	];
	await render(HubView, {
		title: 'Settings',
		areas: [{ id: 'business', label: 'Business', icon: StoreIcon, parts }],
		searchLabel: 'Search',
		empty: 'Nothing found'
	});
	await expect.element(page.getByRole('link', { name: 'Places' })).toBeVisible();
	const search = page.getByRole('searchbox', { name: 'Search' });
	await userEvent.fill(search, 'tax');
	await expect.element(page.getByRole('link', { name: 'Places' })).not.toBeInTheDocument();
	await expect
		.element(page.getByRole('link', { name: 'Company Tax number' }))
		.toHaveAttribute('href', '/company');
	await userEvent.fill(search, 'zzz');
	await expect.element(page.getByText('Nothing found')).toBeVisible();
});
