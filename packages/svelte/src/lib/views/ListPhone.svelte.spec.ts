import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

const rows = [
	{ id: 'a', name: 'Alpha' },
	{ id: 'b', name: 'Beta' }
];
const filters = [{ name: 'plan', label: 'Plan', items: [{ value: 'pro', label: 'Pro' }] }];

afterEach(() => page.viewport(414, 896));

describe('ListView on a phone', () => {
	it('keeps its tools and the main action in one row', async () => {
		await page.viewport(360, 800);
		await render(ListHarness, { rows, phone: true, wide: true, filters, visible: true });
		await expect.element(page.getByRole('button', { name: 'New order' })).toBeVisible();
		const bar = document.querySelector('.miral-tabheader')!;
		const tops = [...bar.querySelectorAll('button')].map((b) => b.getBoundingClientRect().top);
		expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(4);
		const last = bar.lastElementChild!.getBoundingClientRect();
		expect(last.right).toBeLessThanOrEqual(bar.getBoundingClientRect().right);
	});

	it('keeps the actions of a row within reach', async () => {
		await page.viewport(390, 800);
		const onaction = vi.fn();
		await render(ListHarness, { rows, phone: true, actions: ['Edit', 'Remove'], onaction });
		await page.getByRole('button', { name: 'Row actions' }).first().click();
		await page.getByRole('menuitem', { name: 'Remove' }).click();
		await vi.waitFor(() => expect(onaction).toHaveBeenCalledWith('a', 'Remove'));
	});
});
