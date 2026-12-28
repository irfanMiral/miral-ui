import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

const rows = [{ id: 'a', name: 'Alpha' }];

it('gives a press on a row to the page, and still opens the tab with a double press', async () => {
	await page.viewport(1200, 800);
	const onpress = vi.fn();
	const navigated = vi.fn();
	await render(ListHarness, { rows, onpress, navigated, visible: true });
	await page.getByText('Alpha').click();
	await vi.waitFor(() => expect(onpress).toHaveBeenCalledWith(rows[0]));
	expect(navigated).not.toHaveBeenCalled();
	await page.getByText('Alpha').dblClick();
	await vi.waitFor(() => expect(navigated).toHaveBeenCalledWith('/things/a'));
});
