import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

const rows = [
	{ id: 'a', name: 'Alpha' },
	{ id: 'b', name: 'Beta' }
];

describe('the quick look of a list', () => {
	it('opens on a row, moves to the next row, and closes', async () => {
		await page.viewport(1200, 800);
		const navigated = vi.fn();
		await render(ListHarness, { rows, visible: true, navigated, query: 'peek=a' });
		const look = page.getByRole('complementary', { name: 'Quick look' });
		await expect.element(look).toBeVisible();
		await page.getByRole('button', { name: 'Next row' }).click();
		expect(navigated).toHaveBeenLastCalledWith(expect.stringContaining('peek=b'));
		await page.getByRole('button', { name: 'Close' }).click();
		expect(navigated).toHaveBeenLastCalledWith(expect.not.stringContaining('peek='));
	});

	it('shows the record page of the row in its narrow form, with the list under the same header', async () => {
		await page.viewport(1200, 800);
		await render(ListHarness, { rows, visible: true, query: 'peek=a', record: true });
		await expect.element(page.getByText('Record a')).toBeVisible();
		await page.getByRole('textbox', { name: 'Memo' }).fill('kept');
		await expect.element(page.getByRole('textbox', { name: 'Memo' })).toHaveValue('kept');
		expect(document.querySelectorAll('.miral-tabheader').length).toBeGreaterThanOrEqual(1);
	});

	it('is called what its row is called, or else what the record page is called', async () => {
		await page.viewport(1200, 800);
		const { rerender } = await render(ListHarness, {
			rows,
			visible: true,
			query: 'peek=a',
			record: true
		});
		const title = page.getByRole('complementary').getByRole('heading', { level: 2 });
		await expect.element(title).toHaveTextContent('Alpha');
		await rerender({ unnamed: true });
		await expect.element(title).toHaveTextContent('Thing a');
		await rerender({ query: 'peek=b' });
		await expect.element(title).toHaveTextContent('Thing b');
	});
});
