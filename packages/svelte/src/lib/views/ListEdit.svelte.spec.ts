import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

interface Row {
	id: string;
	name: string;
	plan?: string;
}
const rows: Row[] = [
	{ id: 'a', name: 'A', plan: 'Pro' },
	{ id: 'b', name: 'B', plan: 'Basic' },
	{ id: 'c', name: 'C' }
];
const plans = () =>
	[...document.querySelectorAll('.miral-row')]
		.map((row) => row.lastElementChild)
		.map((cell) => cell?.querySelector('input')?.value ?? cell?.textContent?.trim())
		.join(' ');
const cell = (text: string) => page.getByRole('gridcell', { name: text, exact: true });
const field = () => page.getByRole('textbox', { name: 'Plan' });
const row = (index: number) => document.querySelectorAll<HTMLElement>('.miral-row')[index];

beforeEach(() => localStorage.clear());

describe('editing in a ListView', () => {
	it('shows the new value at once, and stores it', async () => {
		let stored: () => void = () => {};
		const onsave = vi.fn(() => new Promise<void>((resolve) => (stored = resolve)));
		const navigated = vi.fn();
		await render(ListHarness, { rows, onsave, navigated, limit: 5 });
		await cell('Pro').click();
		await expect.element(field()).toHaveFocus();
		await field().fill('Max');
		await userEvent.keyboard('{Enter}');
		await expect.poll(plans).toBe('Max Basic ');
		expect(onsave).toHaveBeenCalledExactlyOnceWith({ id: 'a', name: 'A', plan: 'Max' });
		await expect.element(field()).toHaveValue('Basic');
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => document.activeElement).toBe(row(1));
		expect(navigated).not.toHaveBeenCalled();
		stored();
	});

	it('puts the old value back when the server says no', async () => {
		await render(ListHarness, { rows, limit: 5, onsave: () => Promise.reject(new Error('no')) });
		await cell('Pro').click();
		await field().fill('Max');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByText('Not saved')).toBeVisible();
		await expect.poll(plans).toBe('Pro Basic ');
	});

	it('goes on with Tab, over cells that cannot be changed, and gives up with Escape', async () => {
		const onsave = vi.fn();
		await render(ListHarness, { rows, onsave, limit: 5 });
		await expect.poll(plans).toBe('Pro Basic ');
		row(0).focus();
		await userEvent.keyboard('{F2}');
		await expect.element(field()).toHaveValue('Pro');
		await userEvent.keyboard('{Tab}');
		await expect.element(field()).toHaveValue('Basic');
		await field().fill('Max');
		await userEvent.keyboard('{Escape}');
		await expect.poll(plans).toBe('Pro Basic ');
		await expect.poll(() => document.activeElement).toBe(row(1));
		expect(onsave).not.toHaveBeenCalled();
	});

	it('keeps the field open for a text that makes no sense', async () => {
		const onsave = vi.fn();
		await render(ListHarness, { rows, onsave, limit: 5 });
		await cell('Pro').click();
		await field().fill(' ');
		await userEvent.keyboard('{Enter}');
		await expect.element(field()).toHaveAttribute('aria-invalid', 'true');
		await expect.element(page.getByText('Not a plan')).toBeVisible();
		(document.activeElement as HTMLElement).blur();
		await expect.poll(plans).toBe('Pro Basic ');
		expect(onsave).not.toHaveBeenCalled();
	});

	it('builds each edit on the row the server stored before it', async () => {
		let first: () => void = () => {};
		const gate = new Promise<void>((resolve) => (first = resolve));
		const onsave = vi.fn(async (row: Row) => {
			await gate;
			return { ...row, name: 'stored' };
		});
		await render(ListHarness, { rows, onsave, limit: 5 });
		await expect.poll(plans).toBe('Pro Basic ');
		for (const plan of ['One', 'Two']) {
			row(0).focus();
			await userEvent.keyboard('{F2}');
			await field().fill(plan);
			await userEvent.keyboard('{Enter}');
			await expect.poll(plans).toContain(plan);
		}
		expect(onsave).toHaveBeenCalledTimes(1);
		first();
		await expect.poll(() => onsave.mock.calls.length).toBe(2);
		expect(onsave).toHaveBeenLastCalledWith({ id: 'a', name: 'stored', plan: 'Two' });
	});
});
