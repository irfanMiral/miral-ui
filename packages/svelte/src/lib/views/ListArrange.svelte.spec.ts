import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import ListHarness from './ListHarness.svelte';

const rows = ['a', 'b', 'c'].map((id) => ({ id, name: `Row ${id}` }));
const heads = () =>
	[...document.querySelectorAll('[data-column]')].map((head) => head.textContent?.trim()).join(' ');
const lines = () =>
	[...document.querySelectorAll('.miral-row')]
		.map(
			(row) => row.querySelector('[data-align], [role="gridcell"]:not([data-handle])')?.textContent
		)
		.map((text) => text?.trim().slice(-1))
		.join('');
const head = (id: string) => document.querySelector<HTMLElement>(`[data-column="${id}"]`)!;
const row = (index: number) => document.querySelectorAll<HTMLElement>('.miral-row')[index];
const send = (target: EventTarget, type: string, x: number, y: number) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y })
	);

/** Drags one element to a share (0 to 1) of another, along both axes. */
function drag(from: HTMLElement, to: HTMLElement, share: number) {
	const a = from.getBoundingClientRect();
	const b = to.getBoundingClientRect();
	send(from, 'pointerdown', a.left + 2, a.top + 2);
	send(window, 'pointermove', b.left + b.width * share, b.top + b.height * share);
	send(window, 'pointerup', 0, 0);
}

beforeEach(() => localStorage.clear());

describe('columns of a ListView', () => {
	it('moves by dragging a header, and remembers it', async () => {
		const first = await render(ListHarness, { rows, wide: true });
		await expect.poll(heads).toBe('Name City Plan Price');
		drag(head('plan'), head('city'), 0.2);
		await expect.poll(heads).toBe('Name Plan City Price');
		await first.unmount();
		await render(ListHarness, { rows, wide: true });
		await expect.poll(heads).toBe('Name Plan City Price');
	});

	it('pins from the right click menu, and a pinned column stays in view', async () => {
		await render(ListHarness, { rows, wide: true });
		await page.getByRole('columnheader', { name: 'Plan' }).click({ button: 'right' });
		await page.getByRole('menuitem', { name: 'Pin', exact: true }).click();
		await expect.poll(heads).toBe('Plan Name City Price');
		const left = head('plan').getBoundingClientRect().left;
		const scroller = document.querySelector<HTMLElement>('.miral-row')!.closest('.overflow-auto')!;
		scroller.scrollLeft = 200;
		await expect.poll(() => document.querySelector('[data-scrolled]')).not.toBeNull();
		// The block moves up to the edge, by no more than the row's own padding.
		expect(Math.abs(head('plan').getBoundingClientRect().left - left)).toBeLessThan(1);
		const cell = row(0).querySelector('.miral-pinned [role="gridcell"]')!;
		expect(Math.abs(cell.getBoundingClientRect().left - left)).toBeLessThan(1);
		// The head follows the rows.
		const city = row(0).querySelectorAll('[role="gridcell"]')[2];
		await expect
			.poll(() => head('city').getBoundingClientRect().left - city.getBoundingClientRect().left)
			.toBe(0);
	});

	it('arranges from the columns menu with the keyboard, and resets', async () => {
		await page.viewport(1200, 800);
		await render(ListHarness, { rows, wide: true });
		await page.getByRole('button', { name: 'Columns' }).click();
		page.getByRole('button', { name: 'Move earlier: Price' }).element().focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(heads).toBe('Name City Price Plan');
		await page.getByRole('button', { name: 'Reset' }).click();
		await expect.poll(heads).toBe('Name City Plan Price');
	});
});

describe('a column that is off at the start', () => {
	it('is out of view, turns on from the menu, and the choice is kept', async () => {
		await page.viewport(1200, 800);
		const first = await render(ListHarness, { rows, wide: true, offNote: true });
		await expect.poll(heads).toBe('Name City Plan Price');
		await page.getByRole('button', { name: 'Columns' }).click();
		await page.getByRole('checkbox', { name: 'Note' }).click();
		await expect.poll(heads).toContain('Note');
		await first.unmount();
		await render(ListHarness, { rows, wide: true, offNote: true });
		await expect.poll(heads).toContain('Note');
	});

	it('goes back to off when turned off again, and on Reset', async () => {
		await page.viewport(1200, 800);
		await render(ListHarness, { rows, wide: true, offNote: true });
		await page.getByRole('button', { name: 'Columns' }).click();
		await page.getByRole('checkbox', { name: 'Note' }).click();
		await expect.poll(heads).toContain('Note');
		await page.getByRole('button', { name: 'Reset' }).click();
		await expect.poll(heads).toBe('Name City Plan Price');
	});

	it('keeps hiding an ordinary column as before, beside the one that is off', async () => {
		await page.viewport(1200, 800);
		const first = await render(ListHarness, { rows, wide: true, offNote: true });
		await page.getByRole('button', { name: 'Columns' }).click();
		await page.getByRole('checkbox', { name: 'City' }).click();
		await expect.poll(heads).toBe('Name Plan Price');
		await first.unmount();
		await render(ListHarness, { rows, wide: true, offNote: true });
		await expect.poll(heads).toBe('Name Plan Price');
	});
});

describe('sorting a ListView', () => {
	it('adds a column with Shift, and shows the rank of each', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, wide: true, navigated, query: 'sort=city' });
		await page.getByRole('button', { name: 'Plan' }).click({ modifiers: ['Shift'] });
		expect(navigated).toHaveBeenLastCalledWith('/things?sort=city%2Cplan');
		await page.getByRole('button', { name: 'Plan' }).click();
		expect(navigated).toHaveBeenLastCalledWith('/things?sort=plan');
	});

	it('numbers the columns once there are two', async () => {
		await render(ListHarness, { rows, wide: true, query: 'sort=plan,-city' });
		await expect.poll(heads).toBe('Name City Plan Price');
		const rank = (id: string) => head(id).querySelector<HTMLElement>('[data-rank]')?.dataset.rank;
		expect([rank('city'), rank('plan'), rank('price')]).toEqual(['2', '1', undefined]);
		expect(head('plan').getAttribute('aria-sort')).toBe('ascending');
		expect(head('city').getAttribute('aria-sort')).toBeNull();
	});
});

describe('rows of a ListView', () => {
	it('moves by the handle and tells the new place', async () => {
		const onmove = vi.fn();
		await render(ListHarness, { rows, onmove, limit: 20 });
		await expect.poll(lines).toBe('abc');
		drag(row(0).querySelector('[data-handle]')!, row(2), 0.9);
		await vi.waitFor(() => expect(onmove).toHaveBeenCalledExactlyOnceWith({ id: 'a', index: 2 }));
	});

	it('shows the move at once, and takes it back when it fails', async () => {
		let fail = () => {};
		const onmove = () => new Promise<void>((_, reject) => (fail = () => reject(new Error('no'))));
		await render(ListHarness, { rows, onmove, limit: 20 });
		await expect.poll(lines).toBe('abc');
		row(2).focus();
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
		await expect.poll(lines).toBe('acb');
		expect(document.activeElement).toBe(row(1));
		fail();
		await expect.poll(lines).toBe('abc');
	});

	it('counts from the start of the whole list on a later page', async () => {
		const onmove = vi.fn();
		await render(ListHarness, { rows, total: 9, onmove, limit: 3, query: 'page=2' });
		await expect.poll(lines).toBe('abc');
		row(0).focus();
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
		await vi.waitFor(() => expect(onmove).toHaveBeenCalledWith({ id: 'a', index: 4 }));
	});

	it('does not move rows while the list is searched', async () => {
		const onmove = vi.fn();
		await render(ListHarness, { rows, onmove, limit: 20, query: 'q=row' });
		await expect.poll(lines).toBe('abc');
		row(0).focus();
		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
		drag(row(0).querySelector('[data-handle]')!, row(2), 0.9);
		expect(onmove).not.toHaveBeenCalled();
	});
});
