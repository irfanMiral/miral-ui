import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import TreePaneHarness from './TreePaneHarness.svelte';

describe('a tree pane', () => {
	it('shows the tree under a search field and opens a row', async () => {
		const onopen = vi.fn();
		await render(TreePaneHarness, { onopen });
		await expect.element(page.getByRole('searchbox', { name: 'Search things' })).toBeVisible();
		await page.getByRole('treeitem', { name: /Lamp/ }).click();
		expect(onopen).toHaveBeenCalledWith('lamp');
	});

	it('hands the typed words to the app and shows the empty words', async () => {
		await render(TreePaneHarness, { onopen: vi.fn(), empty: 'Nothing here' });
		await expect.element(page.getByText('Nothing here')).toBeVisible();
		await page.getByRole('searchbox', { name: 'Search things' }).fill('xy');
		await expect.element(page.getByText('Typed: xy')).toBeVisible();
	});

	it('puts the scroll position back when it is shown again', async () => {
		await render(TreePaneHarness, { onopen: vi.fn(), top: 120, many: true });
		const box = page.getByTestId('pane').element().querySelector('.overflow-y-auto') as HTMLElement;
		await expect.poll(() => box.scrollTop).toBe(120);
	});
});
