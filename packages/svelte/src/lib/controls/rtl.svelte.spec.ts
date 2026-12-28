import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavHarness from './NavHarness.svelte';
import Pagination from './Pagination.svelte';

// Right-to-left: arrow keys follow the reading direction, with no provider needed.
beforeEach(() => document.documentElement.setAttribute('dir', 'rtl'));
afterEach(() => document.documentElement.removeAttribute('dir'));

describe('right to left', () => {
	it('Tabs: ArrowLeft moves to the next tab', async () => {
		await render(NavHarness);
		const one = page.getByRole('tab', { name: 'One' });
		one.element().focus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(page.getByRole('tab', { name: 'Two' })).toHaveFocus();
	});

	it('Tabs: ArrowRight goes back to the previous tab', async () => {
		await render(NavHarness);
		page.getByRole('tab', { name: 'One' }).element().focus();
		await userEvent.keyboard('{ArrowLeft}{ArrowRight}');
		await expect.element(page.getByRole('tab', { name: 'One' })).toHaveFocus();
	});

	it('Pagination: Next still steps forward', async () => {
		await render(Pagination, { page: 1, pageCount: 3 });
		await page.getByRole('button', { name: 'Next' }).click();
		await expect
			.element(page.getByRole('button', { name: '2' }))
			.toHaveAttribute('aria-current', 'page');
	});
});
