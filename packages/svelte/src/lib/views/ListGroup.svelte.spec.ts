import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

const rows = ['Pro', 'Basic', 'Pro'].map((plan, i) => ({ id: `${i}`, name: `Row ${i}`, plan }));
const lines = () =>
	[...document.querySelectorAll('.miral-row, .miral-group')]
		.map((line) => line.textContent?.replace(/\s+/g, ' ').trim())
		.join(', ');
const grouped = { rows, onsave: vi.fn(), query: 'group=plan' };

beforeEach(() => localStorage.clear());
afterEach(() => page.viewport(414, 896));

describe('groups in a ListView', () => {
	it('are chosen in the toolbar, and stand in the address', async () => {
		const navigated = vi.fn();
		await page.viewport(1200, 800);
		await render(ListHarness, { ...grouped, query: '', navigated });
		await page.getByRole('button', { name: 'Group by' }).click();
		await page.getByRole('menuitemradio', { name: 'Plan' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?group=plan');
	});

	it('show every row with a count, though a page holds fewer', async () => {
		await render(ListHarness, { ...grouped, limit: 2 });
		await expect.poll(lines).toBe('Basic 1, Row 1Basic, Pro 2, Row 0Pro, Row 2Pro');
	});

	it('do not count what may be on another page', async () => {
		await render(ListHarness, { ...grouped, limit: 5, total: 40 });
		await expect.poll(lines).toBe('Basic, Row 1Basic, Pro, Row 0Pro, Row 2Pro');
	});

	it('fold by a press, and stay folded', async () => {
		const first = await render(ListHarness, grouped);
		await page.getByRole('row', { name: 'Pro 2' }).click();
		await expect.poll(lines).toBe('Basic 1, Row 1Basic, Pro 2');
		await first.unmount();
		await render(ListHarness, grouped);
		await expect.poll(lines).toBe('Basic 1, Row 1Basic, Pro 2');
	});

	it('fold and open with the arrow keys, also from a row inside', async () => {
		await render(ListHarness, grouped);
		await expect.poll(lines).toContain('Pro 2');
		document.querySelectorAll<HTMLElement>('.miral-row')[2].focus();
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		await expect.poll(lines).toBe('Basic 1, Row 1Basic, Pro 2');
		await userEvent.keyboard('{ArrowRight}');
		await expect.poll(lines).toBe('Basic 1, Row 1Basic, Pro 2, Row 0Pro, Row 2Pro');
		expect(document.activeElement?.className).toBe('miral-group');
	});
});
