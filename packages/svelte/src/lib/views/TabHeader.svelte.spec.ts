import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HeaderHarness from './HeaderHarness.svelte';
import '../styles/styles.css';

beforeEach(() => page.viewport(1200, 800));
afterEach(() => page.viewport(414, 896));

const header = () => document.querySelector<HTMLElement>('.miral-tabheader')!;

describe('TabHeader', () => {
	it('stays one row of one height, however little room there is', async () => {
		await render(HeaderHarness, {
			title: 'A title that is far too long for a narrow window to show'
		});
		const wide = header().getBoundingClientRect().height;
		for (const width of [900, 600, 390]) {
			await page.viewport(width, 800);
			const box = header().getBoundingClientRect();
			expect(box.height).toBe(wide);
			for (const child of header().children) {
				expect(child.getBoundingClientRect().height).toBeLessThanOrEqual(wide);
			}
		}
	});

	it('keeps a short title whole on a phone and lets its status word go under it', async () => {
		await page.viewport(390, 800);
		await render(HeaderHarness, { title: 'ORD-2026-000258', badge: 'Waiting for payment' });
		const title = document.querySelector<HTMLElement>('.miral-tabheader h1 span')!;
		expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
		const word = page.getByText('Waiting for payment').element().getBoundingClientRect();
		expect(word.right).toBeLessThanOrEqual(header().getBoundingClientRect().right);
		expect(word.bottom).toBeLessThanOrEqual(header().getBoundingClientRect().bottom + 1);
	});

	it('saves only the changed forms, one after the other, and names the one that failed', async () => {
		const saved = vi.fn();
		await render(HeaderHarness, { fail: true, onsave: saved });
		await page.getByRole('textbox', { name: 'Alpha field' }).fill('a');
		await page.getByRole('textbox', { name: 'Beta field' }).fill('b');
		await page.getByRole('button', { name: 'Bar save' }).click();
		await expect.element(page.getByText('result Beta: refused')).toBeVisible();
		expect(saved).toHaveBeenCalledTimes(1);
		expect(saved).toHaveBeenCalledWith('Alpha');
	});

	it('saves with Ctrl+S and shows a dot while something is changed', async () => {
		const saved = vi.fn();
		await render(HeaderHarness, { onsave: saved });
		expect(document.querySelector('[role=img][aria-label="Unsaved changes"]')).toBeNull();
		await page.getByRole('textbox', { name: 'Alpha field' }).fill('a');
		await expect.element(page.getByRole('img', { name: 'Unsaved changes' })).toBeVisible();
		await userEvent.keyboard('{Control>}s{/Control}');
		await vi.waitFor(() => expect(saved).toHaveBeenCalledWith('Alpha'));
	});

	it('saves without closing with Apply', async () => {
		const saved = vi.fn();
		await render(HeaderHarness, { onsave: saved });
		await page.getByRole('textbox', { name: 'Alpha field' }).fill('a');
		await page.getByRole('button', { name: 'Apply' }).click();
		await vi.waitFor(() => expect(saved).toHaveBeenCalledWith('Alpha'));
		await expect.element(page.getByRole('textbox', { name: 'Alpha field' })).toHaveValue('a');
	});

	it('asks once before Discard throws changes away', async () => {
		await render(HeaderHarness, {});
		await page.getByRole('textbox', { name: 'Alpha field' }).fill('a');
		await page.getByRole('button', { name: 'Discard' }).click();
		await expect.element(page.getByRole('alertdialog')).toBeVisible();
		await page.getByRole('button', { name: 'Keep editing' }).click();
		await expect.element(page.getByRole('textbox', { name: 'Alpha field' })).toHaveValue('a');
		await page.getByRole('button', { name: 'Discard' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Discard' }).click();
		await expect.element(page.getByRole('textbox', { name: 'Alpha field' })).toHaveValue('');
	});
});
