import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LayoutHarness from './LayoutHarness.svelte';

describe('parts of a page', () => {
	it('names the section and lists its items with what stands at their end', async () => {
		await render(LayoutHarness, { names: ['Ada', 'Grace'] });
		await expect.element(page.getByRole('region', { name: 'People' })).toBeVisible();
		await expect.element(page.getByRole('list', { name: 'Names' })).toBeVisible();
		await expect.element(page.getByRole('listitem').last()).toHaveTextContent('Grace 5');
	});

	it('says that a list is empty, and shows a message only when there is one', async () => {
		const screen = await render(LayoutHarness, {});
		await expect.element(page.getByText('Nobody yet')).toBeVisible();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
		await screen.rerender({ problem: 'No connection' });
		await expect.element(page.getByRole('alert')).toHaveTextContent('No connection');
	});
});
