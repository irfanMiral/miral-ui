import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import RailHarness from './RailHarness.svelte';

const bar = () => document.querySelector('nav')!;
const names = () => [...bar().querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));

describe('the bottom bar of a phone', () => {
	it('shows as many modules as fit and keeps the rest behind More', async () => {
		await page.viewport(390, 800);
		const onselect = vi.fn();
		await render(RailHarness, { onselect });
		await expect.element(page.getByRole('button', { name: 'More' })).toBeVisible();
		expect(bar().scrollWidth).toBeLessThanOrEqual(bar().clientWidth);
		const last = bar().lastElementChild!.getBoundingClientRect();
		expect(last.right).toBeLessThanOrEqual(bar().getBoundingClientRect().right);
		expect(names()).toEqual(['Home', 'Sales', 'Products', 'Stock', 'Customers', 'More']);
		await page.getByRole('button', { name: 'More' }).click();
		await page.getByRole('menuitem', { name: 'Reports' }).click();
		expect(onselect).toHaveBeenCalledWith('reports');
	});

	it('keeps the open module in the bar', async () => {
		await page.viewport(390, 800);
		await render(RailHarness, { active: 'settings', onselect: vi.fn() });
		await expect.element(page.getByRole('button', { name: 'Settings' })).toBeVisible();
		expect(names()).toContain('Settings');
	});

	it('needs no More where everything fits', async () => {
		await page.viewport(900, 800);
		await render(RailHarness, { onselect: vi.fn() });
		await expect.element(page.getByRole('button', { name: 'More' })).not.toBeInTheDocument();
		await page.viewport(414, 896);
	});
});
