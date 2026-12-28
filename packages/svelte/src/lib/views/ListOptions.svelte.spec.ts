import { page, userEvent } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import CellsHarness from './CellsHarness.svelte';

const make = (games = ['x', 'x', 'y']) =>
	games.map((game, i) => ({
		id: 'abcdef'[i],
		name: 'ABCDEF'[i],
		game,
		color: 'red',
		day: '2026-01-05',
		live: false,
		offer: '',
		offerName: ''
	}));
const row = (index: number) => document.querySelectorAll<HTMLElement>('.miral-row')[index];
const box = (element: Element | null) => element!.getBoundingClientRect();
const drawn = (count = 3) =>
	expect.poll(() => document.querySelectorAll('.miral-row').length).toBe(count);
const toasts = () => page.getByText('Not saved');
const live = () => page.getByRole('switch', { name: 'Live' }).first();

beforeEach(() => {
	localStorage.clear();
	document.documentElement.dir = 'ltr';
});

describe('cards on a phone', () => {
	const phone = { rows: make(), phone: true, open: true };

	it.each(['ltr', 'rtl'])('keep the tick box off the name (%s)', async (dir) => {
		document.documentElement.dir = dir;
		await render(CellsHarness, { ...phone, bulk: true, actions: ['Copy'] });
		await drawn();
		await page.getByRole('checkbox', { name: 'Select all' }).click();
		await expect.poll(() => row(0).querySelector('[data-tick] > *')).toBeTruthy();
		const tick = box(row(0).querySelector('[data-tick]'));
		const name = box(row(0).querySelector('[data-label="Name"]'));
		const tools = box(row(0).querySelector('.miral-cardtools'));
		const [first, last] = dir === 'ltr' ? [tick, tools] : [tools, tick];
		expect(first.right).toBeLessThanOrEqual(name.left);
		expect(name.right).toBeLessThanOrEqual(last.left);
	});

	it('show one action as a button that a finger can press', async () => {
		const onaction = vi.fn();
		await render(CellsHarness, { ...phone, actions: ['Copy'], onaction });
		await drawn();
		const button = page.getByRole('button', { name: 'Copy' });
		expect(button.elements()).toHaveLength(3);
		expect(box(button.elements()[0]).width).toBeGreaterThanOrEqual(44);
		expect(box(button.elements()[0]).height).toBeGreaterThanOrEqual(44);
		await button.nth(1).click();
		expect(onaction).toHaveBeenCalledExactlyOnceWith('b', 'Copy');
	});

	it('show several actions in a menu', async () => {
		const onaction = vi.fn();
		await render(CellsHarness, { ...phone, actions: ['Copy', 'Hide'], onaction });
		await drawn();
		await page.getByRole('button', { name: 'More' }).nth(2).click();
		await page.getByRole('menuitem', { name: 'Hide' }).click();
		expect(onaction).toHaveBeenCalledExactlyOnceWith('c', 'Hide');
	});

	it('have no button when a row has no action', async () => {
		await render(CellsHarness, { ...phone, actions: [] });
		await drawn();
		expect(document.querySelector('.miral-cardtools')).toBeNull();
	});
});

describe('rows without a group', () => {
	const lines = () =>
		[...document.querySelectorAll('.miral-row, .miral-group')].map((line) =>
			line.matches('.miral-group') ? line.textContent.trim() : line.textContent.trim()[0]
		);

	it('stand without a line, in the order they were loaded', async () => {
		await render(CellsHarness, { rows: make(['', 'x', 'x', '', 'y']), grouped: true, total: 40 });
		await drawn(5);
		expect(lines()).toEqual(['A', 'Game x', 'B', 'C', 'D', 'Game y', 'E']);
		expect(row(3).getAttribute('aria-level')).toBe('1');
		expect(row(4).getAttribute('aria-level')).toBe('2');
	});

	it('have no group to go up to with the arrow keys', async () => {
		await render(CellsHarness, { rows: make(['x', '']), grouped: true, total: 40 });
		await drawn(2);
		row(1).focus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(row(1));
		await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
		expect(document.activeElement?.className).toBe('miral-group');
	});

	it('cover the line of the group before them', async () => {
		await render(CellsHarness, { rows: make(['x', '', '']), grouped: true, total: 40 });
		await drawn();
		const body = document.querySelector<HTMLElement>('.miral-datagrid-body')!;
		body.style.cssText = `flex: none; height: ${box(row(1)).height * 1.5}px`;
		body.scrollTop = body.scrollHeight;
		const { left, top } = box(body);
		await expect
			.poll(() => document.elementFromPoint(left + 60, top + 4)?.closest('[role="row"]')?.className)
			.toBe('miral-row');
	});
});

describe('what an editor says about one row', () => {
	it('is its extra entry', async () => {
		await render(CellsHarness, { rows: make(), open: true, onextra: vi.fn(), extraFor: 'b' });
		await drawn();
		await userEvent.click(row(1).querySelector('[data-edit="offer"]')!);
		await expect.element(page.getByRole('option', { name: 'New' })).toBeVisible();
		await userEvent.keyboard('{Escape}{Escape}');
		await userEvent.click(row(0).querySelector('[data-edit="offer"]')!);
		await expect.element(page.getByRole('option', { name: /Alpha/ })).toBeVisible();
		await expect.element(page.getByRole('option', { name: 'New' })).not.toBeInTheDocument();
	});

	it.each([
		[(one: { name: string }, text: string) => `${one.name} is never ${text}`, 'A is never blue'],
		[() => undefined, 'No']
	])('is why it refuses a text', async (invalid, said) => {
		await render(CellsHarness, { rows: make(), invalid });
		await drawn();
		await userEvent.click(row(0).querySelector('[data-edit="color"]')!);
		await page.getByRole('option', { name: 'blue' }).click();
		await expect.element(page.getByText(said, { exact: true }).first()).toBeVisible();
	});
});

describe('a save that fails', () => {
	const onsave = () => Promise.reject(new Error('no'));
	const states = { a: { status: { kind: 'error' as const, text: 'Sold out' } } };

	it('is told by the row when it shows the error, else by a toast', async () => {
		const onload = vi.fn();
		const view = await render(CellsHarness, { rows: make(), onsave, states, onload });
		await drawn();
		await live().click();
		// The list loads again once the edit is given up.
		await expect.poll(() => onload.mock.calls.length).toBe(2);
		await expect.element(live()).not.toBeChecked();
		expect(toasts().elements()).toHaveLength(0);
		await view.rerender({ states: {} });
		await live().click();
		await expect.element(toasts().first()).toBeVisible();
	});
});

it('draws the buttons of the page at the end of the tool row', async () => {
	const onown = vi.fn();
	await render(CellsHarness, { rows: make(), onown });
	await drawn();
	const button = page.getByRole('button', { name: 'Match everything' });
	expect(button.element().closest('.miral-tabheader')).not.toBeNull();
	await button.click();
	expect(onown).toHaveBeenCalledOnce();
});
