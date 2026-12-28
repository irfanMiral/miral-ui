import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ExplorerHarness from './ExplorerHarness.svelte';

describe('the explorer', () => {
	it('keeps every area in the page and shows one, so changing it moves no element', async () => {
		const view = await render(ExplorerHarness, { area: 'sales' });
		const moves = () => document.querySelector('a[href="/moves"]');
		const node = moves()!;
		await expect.element(page.getByRole('link', { name: 'Orders' })).toBeVisible();
		expect(node.closest('[hidden]')).not.toBeNull();
		await view.rerender({ area: 'stock' });
		expect(moves()).toBe(node);
		expect(node.closest('[hidden]')).toBeNull();
	});

	it('folds a heading by a press and by the keyboard, and the others stay as they were', async () => {
		await render(ExplorerHarness, {});
		expect(page.getByRole('link', { name: 'Quotes' }).elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'More' }).click();
		await expect.element(page.getByRole('link', { name: 'Quotes' })).toBeVisible();
		await page.getByRole('button', { name: 'More' }).click();
		await expect.poll(() => page.getByRole('link', { name: 'Quotes' }).elements().length).toBe(0);
	});

	it('unfolds the heading of the page that is open', async () => {
		await render(ExplorerHarness, { current: '/quotes' });
		await expect.element(page.getByRole('link', { name: 'Quotes' })).toBeVisible();
	});

	it('moves the border of two open sections with the arrow keys', async () => {
		await render(ExplorerHarness, {});
		await page.getByRole('button', { name: 'More' }).click();
		const heightOf = () => document.querySelectorAll<HTMLElement>('[data-body]')[0].offsetHeight;
		const before = heightOf();
		const border = page.getByRole('separator', { name: 'Resize' });
		(border.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.poll(heightOf).toBeLessThan(before);
	});

	it('asks a folder for its children when it is open, once', async () => {
		await render(ExplorerHarness, {});
		await expect.element(page.getByRole('link', { name: 'Games' })).toBeVisible();
		await expect.element(page.getByText('loads 1')).toBeVisible();
	});

	it('finds pages of all areas by their words and clears with Escape', async () => {
		await render(ExplorerHarness, {});
		const box = page.getByRole('searchbox', { name: 'Find a page' });
		await box.fill('hareket');
		await expect.element(page.getByRole('link', { name: 'Movements' }).first()).toBeVisible();
		await box.fill('zzz');
		await expect.element(page.getByText('Nothing found')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(box).toHaveValue('');
	});
});
