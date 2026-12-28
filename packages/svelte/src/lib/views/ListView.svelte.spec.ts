import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ListHarness from './ListHarness.svelte';

const rows = [
	{ id: 'a', name: 'Alpha' },
	{ id: 'b', name: 'Beta' }
];

/** A row has its checkbox while it is pointed at. */
async function tick(name: string) {
	await page.getByRole('row', { name: new RegExp(name) }).hover();
	await page.getByRole('checkbox', { name }).click();
}

describe('ListView', () => {
	it('shows rows and the range summary when there is more than one page', async () => {
		await render(ListHarness, { rows, total: 5 });
		await expect.element(page.getByText('Alpha')).toBeVisible();
		await expect.element(page.getByText('1-2 of 5')).toBeVisible();
	});

	it('keeps the bulk actions that fit in the bar and puts the rest in the menu, none cut', async () => {
		const onbulk = vi.fn();
		await render(ListHarness, { rows, onbulk, extras: 12 });
		await tick('Beta');
		const bar = page.getByRole('toolbar');
		await expect.element(bar.getByRole('button', { name: 'Delete' })).toBeVisible();
		await expect
			.element(bar.getByRole('button', { name: 'Extra action number 12' }))
			.not.toBeInTheDocument();
		await bar.getByRole('button', { expanded: false }).click();
		await page.getByRole('menuitem', { name: 'Extra action number 12' }).click();
		await vi.waitFor(() => expect(onbulk).toHaveBeenCalledWith(['b']));
	});

	it('ticks rows, shows the bulk bar, confirms, then runs on the ticked ids', async () => {
		const onbulk = vi.fn();
		await render(ListHarness, { rows, onbulk });
		await tick('Beta');
		await expect.element(page.getByText('1 selected').first()).toBeVisible();
		await page.getByRole('toolbar').getByRole('button', { name: 'Delete' }).click();
		await expect.element(page.getByText('Delete 1 things?')).toBeVisible();
		expect(onbulk).not.toHaveBeenCalled();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
		await vi.waitFor(() => expect(onbulk).toHaveBeenCalledWith(['b']));
	});

	it('runs a reversible action at once and offers Undo', async () => {
		const onbulk = vi.fn();
		const onundo = vi.fn();
		await render(ListHarness, { rows, onbulk, onundo });
		await tick('Alpha');
		await page.getByRole('toolbar').getByRole('button', { name: 'Delete' }).click();
		await vi.waitFor(() => expect(onbulk).toHaveBeenCalledWith(['a']));
		expect(onundo).not.toHaveBeenCalled();
		await page.getByRole('button', { name: 'Undo' }).click();
		await vi.waitFor(() => expect(onundo).toHaveBeenCalledWith(['a']));
	});

	it('opens a row by a press, and never by its tick cell', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, navigated, onbulk: vi.fn() });
		const row = page.getByRole('row', { name: /Alpha/ });
		await row.hover();
		await row
			.getByRole('gridcell')
			.first()
			.click({ position: { x: 1, y: 1 } });
		await expect.element(page.getByText('1 selected').first()).toBeVisible();
		expect(navigated).not.toHaveBeenCalled();
		await page.getByText('Alpha').click();
		await vi.waitFor(() => expect(navigated).toHaveBeenCalled());
	});

	it('Space ticks the focused row and Ctrl+A ticks all', async () => {
		await render(ListHarness, { rows, onbulk: vi.fn() });
		const first = page.getByRole('row', { name: /Alpha/ });
		(first.element() as HTMLElement).focus();
		await userEvent.keyboard(' ');
		await expect.element(page.getByText('1 selected').first()).toBeVisible();
		await userEvent.keyboard('{Control>}a{/Control}');
		await expect.element(page.getByText('2 selected').first()).toBeVisible();
	});

	it('draws the tools of the row that is pointed at, and runs them on that row', async () => {
		const onbulk = vi.fn();
		const navigated = vi.fn();
		await render(ListHarness, { rows, onbulk, onundo: vi.fn(), navigated });
		await page.getByRole('row', { name: /Beta/ }).hover();
		const remove = page.getByRole('button', { name: 'Delete' });
		await expect.element(remove).toBeVisible();
		expect(remove.elements()).toHaveLength(1);
		await remove.click();
		await vi.waitFor(() => expect(onbulk).toHaveBeenCalledWith(['b']));
		expect(navigated).not.toHaveBeenCalled();
	});

	it('shows the box of every row all the time, not on hover', async () => {
		await render(ListHarness, { rows, onbulk: vi.fn() });
		await expect.element(page.getByRole('row', { name: /Beta/ })).toBeVisible();
		const boxes = () => document.querySelectorAll('.miral-row [data-slot="checkbox"]').length;
		await expect.poll(boxes).toBe(2);
	});

	it('asks again after a no', async () => {
		const onbulk = vi.fn();
		await render(ListHarness, { rows, onbulk });
		await tick('Beta');
		const remove = page.getByRole('toolbar').getByRole('button', { name: 'Delete' });
		await remove.click();
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await remove.click();
		await expect.element(page.getByRole('alertdialog')).toBeVisible();
	});

	it('loads once, and in a hidden tab only when it is shown', async () => {
		const onload = vi.fn();
		const { rerender } = await render(ListHarness, { rows, onload, visible: false });
		expect(onload).not.toHaveBeenCalled();
		await rerender({ visible: true });
		await expect.element(page.getByText('Alpha')).toBeVisible();
		await rerender({ visible: false });
		await rerender({ visible: true });
		expect(onload).toHaveBeenCalledTimes(1);
	});

	it('shows the empty text', async () => {
		await render(ListHarness, { rows: [] });
		await expect.element(page.getByText('Nothing here')).toBeVisible();
	});

	it('announces a failed load', async () => {
		await render(ListHarness, { fail: true });
		await expect.element(page.getByText('Could not load')).toBeVisible();
	});

	it('keeps its rows when reading them again fails', async () => {
		const { rerender } = await render(ListHarness, { rows, onbulk: () => {}, onundo: () => {} });
		await tick('Beta');
		await rerender({ fail: true });
		await page.getByRole('toolbar').getByRole('button', { name: 'Delete' }).click();
		await expect.element(page.getByText('Could not load')).toBeVisible();
		await expect.element(page.getByText('Alpha')).toBeVisible();
	});

	it('searches with Enter by going to the address with the term', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, navigated });
		await page.getByRole('searchbox', { name: 'Search things' }).fill('alp');
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(navigated).toHaveBeenCalled());
		expect(navigated.mock.calls[0][0]).toContain('q=alp');
	});

	it('goes to the next page from the keyboard', async () => {
		const navigated = vi.fn();
		await render(ListHarness, { rows, total: 5, navigated });
		const next = page.getByRole('button', { name: 'Next' });
		next.element().focus();
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(navigated).toHaveBeenCalled());
		expect(navigated.mock.calls[0][0]).toContain('page=2');
	});
});
