import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import MenuItemsHarness from './MenuItemsHarness.svelte';

describe('MenuItems', () => {
	it('runs a plain entry and a ticked one once each', async () => {
		const run = vi.fn();
		await render(MenuItemsHarness, { run });
		await page.getByRole('button', { name: 'Open' }).click();
		await page.getByRole('menuitem', { name: 'Theme' }).click();
		await page.getByRole('menuitemcheckbox', { name: 'Dark' }).click();
		await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(1));
		expect(run).toHaveBeenCalledWith('dark');
	});
});
