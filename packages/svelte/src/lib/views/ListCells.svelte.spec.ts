import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import CellsHarness from './CellsHarness.svelte';

const make = () =>
	['a', 'b', 'c'].map((id, i) => ({
		id,
		name: id.toUpperCase(),
		game: i < 2 ? 'x' : 'y',
		color: 'red',
		day: '2026-01-05',
		live: false,
		offer: '',
		offerName: ''
	}));
const row = (index: number) => document.querySelectorAll<HTMLElement>('.miral-row')[index];
const cell = (index: number, id: string) =>
	row(index).querySelector<HTMLElement>(`[data-edit="${id}"]`)!;
const editing = () => {
	const at = document.querySelector<HTMLElement>('[data-editing]');
	const rows = [...document.querySelectorAll('.miral-row')];
	return at && `${rows.indexOf(at.closest('.miral-row')!)} ${at.dataset.edit}`;
};
const offer = () => page.getByRole('combobox', { name: 'Offer' });
const drawn = () => expect.poll(() => document.querySelectorAll('.miral-row').length).toBe(3);
const last = (mock: Mock) => mock.mock.lastCall?.[0] as unknown;
const press = (keys: string) => userEvent.keyboard(keys);

beforeEach(() => localStorage.clear());

describe('fields in a ListView', () => {
	it('picks from a choice with the keyboard and goes to the next row', async () => {
		const onsave = vi.fn();
		await render(CellsHarness, { rows: make(), onsave });
		await drawn();
		await userEvent.click(cell(0, 'color'));
		await expect.element(page.getByRole('option', { name: 'blue' })).toBeVisible();
		await press('{ArrowDown}{Enter}');
		await expect.poll(() => last(onsave)).toMatchObject({ id: 'a', color: 'blue' });
		await expect.poll(editing).toBe('1 color');
		await press('{Escape}');
		await expect.poll(editing).toBeNull();
		await expect.poll(() => document.activeElement).toBe(row(1));
	});

	it('finds an offer on the server, shows its name at once and moves on', async () => {
		const onsave = vi.fn(() => new Promise<void>(() => {}));
		await render(CellsHarness, { rows: make(), onsave, open: true });
		await drawn();
		expect(page.getByRole('button', { name: 'Offer Choose' }).elements()).toHaveLength(3);
		expect(offer().elements()).toHaveLength(0);
		row(0).focus();
		await press('{Tab}');
		await expect.poll(editing).toBe('0 offer');
		await expect.element(offer()).toHaveFocus();
		await press('bet');
		await expect.element(page.getByRole('option', { name: /Beta/ })).toBeVisible();
		await expect.element(page.getByRole('option', { name: /Alpha/ })).not.toBeInTheDocument();
		await press('{Enter}');
		await expect.poll(editing).toBe('1 offer');
		await expect.poll(() => cell(0, 'offer').textContent).toContain('Beta');
		expect(onsave).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ offer: 'beta', offerName: 'Beta' })
		);
	});

	it('leaves the table with Tab after the last open field', async () => {
		await render(CellsHarness, { rows: make(), open: true });
		await drawn();
		await userEvent.click(cell(2, 'offer'));
		await expect.poll(editing).toBe('2 offer');
		await press('{Tab}');
		await expect.poll(editing).toBeNull();
		expect(row(2).contains(document.activeElement)).toBe(false);
	});

	it('saves a proposed value with Enter, and only then', async () => {
		const onsave = vi.fn();
		const rows = make().map((one) => ({ ...one, offer: 'alpha', offerName: 'Alpha' }));
		await render(CellsHarness, { rows, onsave, open: true, proposed: true });
		await drawn();
		row(0).focus();
		await press('{Tab}');
		await expect.element(offer()).toHaveValue('Alpha');
		await press('zzz{Enter}');
		await expect.poll(editing).toBe('0 offer');
		await press('{Tab}');
		await expect.poll(editing).toBe('1 color');
		expect(onsave).not.toHaveBeenCalled();
		row(1).focus();
		await press('{Tab}');
		await expect.poll(editing).toBe('1 offer');
		await press('{Enter}');
		await expect.poll(() => last(onsave)).toMatchObject({ id: 'b', offer: 'alpha' });
		await expect.poll(editing).toBe('2 offer');
	});

	it('offers an entry of the app, with what was typed', async () => {
		const onextra = vi.fn();
		const onsave = vi.fn();
		await render(CellsHarness, { rows: make(), open: true, onextra, onsave });
		await drawn();
		await userEvent.click(cell(0, 'offer'));
		await expect.element(page.getByRole('option', { name: 'New' })).toBeVisible();
		await press('zed');
		await page.getByRole('option', { name: 'New zed' }).click();
		await expect.poll(() => onextra.mock.lastCall as unknown).toMatchObject([{ id: 'a' }, 'zed']);
		expect(onsave).not.toHaveBeenCalled();
		await expect.poll(editing).toBeNull();
	});

	it('goes on when the offer that is linked already is picked again', async () => {
		const onsave = vi.fn();
		const rows = make().map((one) => ({ ...one, offer: 'beta', offerName: 'Beta' }));
		await render(CellsHarness, { rows, open: true, onsave });
		await drawn();
		await userEvent.click(cell(0, 'offer'));
		await expect.element(offer()).toHaveValue('Beta');
		await press('bet');
		await expect.element(page.getByRole('option', { name: /Alpha/ })).not.toBeInTheDocument();
		await expect.element(offer()).toHaveAttribute('aria-activedescendant');
		await press('{Enter}');
		await expect.poll(editing).toBe('1 offer');
		expect(onsave).not.toHaveBeenCalled();
	});

	it('reads a date that was typed', async () => {
		const onsave = vi.fn();
		await render(CellsHarness, { rows: make(), onsave });
		await drawn();
		await userEvent.click(cell(0, 'day'));
		await press('{Escape}');
		await expect.poll(editing).toBeNull();
		row(0).focus();
		await press('{F2}{Escape}');
		await userEvent.click(cell(0, 'color'));
		await press('{Escape}');
		row(0).focus();
		await press('{F2}');
		await expect.poll(editing).toBe('0 color');
		await press('{Tab}');
		await expect.poll(editing).toBe('0 day');
		await page.getByRole('textbox', { name: 'Day' }).fill('2026-02-03');
		await press('{Enter}');
		await expect.poll(() => last(onsave)).toMatchObject({ day: '2026-02-03' });
		await expect.poll(editing).toBe('1 day');
	});

	it('switches at once, by mouse and by keyboard, and takes it back when saving fails', async () => {
		const onsave = vi.fn(() => Promise.reject(new Error('no')));
		await render(CellsHarness, { rows: make(), onsave });
		await drawn();
		const boxes = page.getByRole('switch', { name: 'Live' });
		await boxes.nth(0).click();
		await expect.poll(() => onsave.mock.calls.length).toBe(1);
		await expect.element(boxes.nth(0)).not.toBeChecked();
		await press(' ');
		await expect.poll(() => onsave.mock.calls.length).toBe(2);
		await press('{Enter}');
		await expect.element(boxes.nth(1)).toHaveFocus();
	});

	it('says what is up with a row, and reads out what changes', async () => {
		const rows = make();
		const view = await render(CellsHarness, {
			rows,
			states: { a: { status: { kind: 'busy', text: 'Saving' } }, b: { tone: 'warning' } }
		});
		await drawn();
		expect(row(0).getAttribute('aria-busy')).toBe('true');
		expect(row(1).dataset.tone).toBe('warning');
		await view.rerender({ states: { a: { status: { kind: 'error', text: 'Sold out' } } } });
		await expect.element(page.getByText('A: Sold out')).toBeInTheDocument();
		await expect.element(page.getByRole('gridcell', { name: 'Sold out' })).toBeVisible();
	});

	it('puts the rows of a page in the groups of the app', async () => {
		const online = vi.fn();
		await render(CellsHarness, { rows: make(), total: 40, grouped: true, online });
		await drawn();
		const lines = () => [...document.querySelectorAll('.miral-group b')].map((b) => b.textContent);
		expect(lines()).toEqual(['Game x', 'Game y']);
		await page.getByRole('button', { name: 'Match all' }).first().click();
		expect(online).toHaveBeenCalledOnce();
		expect(document.querySelectorAll('.miral-row')).toHaveLength(3);
		await page.getByText('Game x').click();
		await expect.poll(() => document.querySelectorAll('.miral-row').length).toBe(1);
		await expect.element(page.getByText('1-5 of 40')).toBeVisible();
	});

	it('hands the sort to a server that sorts, and leaves its order alone', async () => {
		const onload = vi.fn();
		const rows = make().reverse();
		await render(CellsHarness, { rows, onload, serverSort: true, query: 'sort=-name,color' });
		await drawn();
		expect(last(onload)).toMatchObject({
			sort: [
				{ id: 'name', dir: 'desc' },
				{ id: 'color', dir: 'asc' }
			]
		});
		expect(row(0).textContent).toContain('C');
	});

	it('draws rows with fields as cards on a phone', async () => {
		const onsave = vi.fn();
		await render(CellsHarness, { rows: make(), phone: true, open: true, onsave });
		await drawn();
		expect(row(0).getBoundingClientRect().height).toBeGreaterThan(120);
		expect(cell(0, 'color').dataset.label).toBe('Color');
		await page.getByRole('button', { name: 'Color red' }).first().click();
		await page.getByRole('option', { name: 'blue' }).click();
		await expect.poll(() => last(onsave)).toMatchObject({ id: 'a', color: 'blue' });
	});
});
