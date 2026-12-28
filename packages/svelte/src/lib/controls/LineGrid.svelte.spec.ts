import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import LineGrid from './LineGrid.svelte';
import LineGridHarness from './LineGridHarness.svelte';

const props = () => ({
	label: 'Lines',
	columns: [{ key: 'name', label: 'Name', width: '1fr' }],
	rows: [{ name: 'Tea' }, { name: 'Cake' }, { name: 'Soup' }],
	addLabel: 'Add',
	removeLabel: 'Remove',
	moveLabels: { up: 'Up', down: 'Down' },
	blank: () => ({ name: '' })
});
const names = () =>
	page
		.getByRole('textbox')
		.elements()
		.map((input) => (input as HTMLInputElement).value);
const grips = () => [...document.querySelectorAll<HTMLElement>('[data-grip]')];

/** Takes the first line by its number and holds it over another line. */
function dragFirstTo(line: number) {
	const table = page.getByRole('table').element();
	// A made-up pointer has no capture to give.
	table.setPointerCapture = () => undefined;
	const middle = (element: HTMLElement) => {
		const box = element.getBoundingClientRect();
		return box.top + box.height / 2;
	};
	const [first] = grips();
	first.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
	const clientY = middle(grips()[line]);
	table.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientY }));
	return table;
}

describe('LineGrid', () => {
	it('shows long column names on one line and does not scroll while there is room', async () => {
		await page.viewport(900, 600);
		await render(LineGrid, {
			...props(),
			moveLabels: undefined,
			min: 3,
			max: 3,
			columns: [
				{ key: 'name', label: 'Name', width: 'minmax(8rem, 2fr)' },
				{ key: 'left', label: 'Still with the customer', width: '5rem', kind: 'number' },
				{ key: 'back', label: 'Quantity returned', width: '5rem', kind: 'number' }
			]
		});
		const lines = document.querySelector<HTMLElement>('.miral-grid-lines')!;
		const box = lines.parentElement!;
		expect(box.scrollWidth).toBe(box.clientWidth);
		const heads = [...lines.querySelectorAll('[role=columnheader]')];
		const cells = [...lines.querySelectorAll('[data-row]:nth-child(3) > *')];
		const left = (all: Element[]) => all.map((one) => Math.round(one.getBoundingClientRect().left));
		expect(left(cells)).toEqual(left(heads));
		expect(heads[2].getBoundingClientRect().height).toBeLessThan(32);
	});

	it('keeps its rows when the fewest and the most are the same', async () => {
		await render(LineGrid, { ...props(), min: 3, max: 3 });
		await page.getByRole('textbox').nth(1).hover();
		await expect.element(page.getByRole('button', { name: 'Up' })).toBeVisible();
		for (const name of ['Remove', 'Add'])
			await expect.element(page.getByRole('button', { name })).not.toBeInTheDocument();
	});

	it('shows a text in place of the field where a cell is decided elsewhere', async () => {
		const fixed = (row: { name: string }) => (row.name === 'Cake' ? '4.20 there' : undefined);
		const columns = [
			...props().columns,
			{ key: 'cost', label: 'Cost', width: '6rem', kind: 'number' as const, fixed }
		];
		await render(LineGrid, { ...props(), columns });
		await expect.element(page.getByText('4.20 there')).toBeVisible();
		expect(page.getByRole('textbox', { name: 'Cost' }).elements()).toHaveLength(2);
	});

	it('draws the buttons of the line that is pointed at, and of no other', async () => {
		await render(LineGrid, props());
		await page.getByRole('textbox').nth(1).hover();
		await expect.element(page.getByRole('button', { name: 'Remove' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Remove' }).elements()).toHaveLength(1);
		await page.getByRole('button', { name: 'Remove' }).click();
		expect(names()).toEqual(['Tea', 'Soup']);
	});

	it('moves a line that is dragged by its number', async () => {
		await render(LineGrid, props());
		const table = dragFirstTo(2);
		await expect.poll(names).toEqual(['Cake', 'Soup', 'Tea']);
		table.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
		await expect.poll(() => document.querySelector('[data-dragged]')).toBeNull();
		expect(names()).toEqual(['Cake', 'Soup', 'Tea']);
	});

	it('has switches for on and off and the fields for a day and a time', async () => {
		await render(LineGrid, {
			...props(),
			columns: [
				{ key: 'live', label: 'Live', width: '4rem', kind: 'switch' },
				{ key: 'from', label: 'From', width: '12rem', kind: 'datetime' }
			],
			rows: [{ live: false, from: '2026-01-05T09:30' }] as never[]
		});
		const box = page.getByRole('switch', { name: 'Live' });
		expect(box.element().getBoundingClientRect().width).toBeGreaterThan(10);
		await box.click();
		await expect.element(box).toBeChecked();
		await expect.element(page.getByLabelText('From')).toHaveValue('2026-01-05T09:30');
	});

	it('keeps a line note behind an icon in the row', async () => {
		await render(LineGrid, {
			...props(),
			columns: [{ key: 'note', label: 'Note', width: '3rem', kind: 'note' }],
			rows: [{ note: '' }] as never[]
		});
		await page.getByRole('button').first().click();
		await page.getByRole('textbox', { name: 'Note' }).fill('no ice');
		await expect.element(page.getByRole('textbox', { name: 'Note' })).toHaveValue('no ice');
	});

	it('scrolls sideways on a phone instead of squeezing its columns', async () => {
		await page.viewport(390, 700);
		const wide = ['a', 'b', 'c', 'd'].map((key) => ({
			key,
			label: key,
			width: 'minmax(0, 1fr)'
		}));
		await render(LineGrid, { ...props(), columns: wide });
		const box = document.querySelector('.miral-grid > div')!;
		expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
		await page.viewport(414, 896);
	});

	it('puts the lines back with Escape', async () => {
		await render(LineGrid, props());
		dragFirstTo(1);
		await expect.poll(names).toEqual(['Cake', 'Tea', 'Soup']);
		await userEvent.keyboard('{Escape}');
		await expect.poll(names).toEqual(['Tea', 'Cake', 'Soup']);
	});

	it('opens the detail of a row under it, named by the button that opens it', async () => {
		await page.viewport(1200, 800);
		await render(LineGridHarness);
		const press = page.getByRole('button', { name: 'Stock: 4' });
		await expect.element(press).toHaveAttribute('aria-expanded', 'false');
		await press.click();
		await expect.element(press).toHaveAttribute('aria-expanded', 'true');
		const id = press.element().getAttribute('aria-controls')!;
		expect(document.getElementById(id)?.textContent).toContain('Codes of Tea');
		await press.click();
		expect(document.getElementById(id)).toBeNull();
	});

	it('folds a column under the first one in a narrow grid, still editable', async () => {
		await page.viewport(700, 800);
		await render(LineGridHarness);
		const cost = document.querySelector<HTMLElement>('[data-row] [data-fold="narrow"]')!;
		const name = document.querySelector<HTMLElement>('[data-row] [data-cell]')!;
		expect(cost.getBoundingClientRect().top).toBeGreaterThan(
			name.getBoundingClientRect().bottom - 2
		);
		const box = document.querySelector('.miral-grid > div')!;
		expect(box.scrollWidth).toBe(box.clientWidth);
		await page.viewport(1200, 800);
		expect(cost.getBoundingClientRect().top).toBeLessThan(name.getBoundingClientRect().bottom);
	});

	it('gives a row one menu with its own entries and the usual ones', async () => {
		await page.viewport(1200, 800);
		await render(LineGridHarness);
		expect(document.querySelectorAll('[data-row] .miral-grid-end button')).toHaveLength(2);
		await page.getByRole('button', { name: 'Row actions' }).first().click();
		await page.getByRole('menuitem', { name: 'Buy' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('buy Tea');
		await page.getByRole('button', { name: 'Row actions' }).first().click();
		await expect.element(page.getByRole('menuitem', { name: 'Remove' })).toBeVisible();
	});

	it('gives a copied row keys of its own', async () => {
		await page.viewport(1200, 800);
		let made = 0;
		const seen: string[][] = [];
		await render(LineGrid, {
			...props(),
			rows: [{ id: '7', name: 'Tea', __key: 'tea', __base: 'x' }],
			duplicateLabel: 'Copy',
			blank: () => ({ name: '', __key: `new-${made++}` }),
			rowKey: (row: object) => (row as { __key: string }).__key,
			actions: (row: object) => {
				seen.push(Object.keys(row));
				return [];
			},
			actionsLabel: 'Row actions'
		});
		await page.getByRole('button', { name: 'Row actions' }).click();
		await page.getByRole('menuitem', { name: 'Copy' }).click();
		expect(names()).toEqual(['Tea', 'Tea']);
		expect(made).toBe(1);
		expect(seen).toContainEqual(['name', '__key']);
	});

	it('asks first when an action has a confirm, and runs it only after a yes', async () => {
		await page.viewport(1200, 800);
		await render(LineGridHarness);
		await page.getByRole('button', { name: 'Row actions' }).first().click();
		await page.getByRole('menuitem', { name: 'Drop' }).click();
		await expect.element(page.getByText('Really drop it?')).toBeVisible();
		await expect.element(page.getByRole('status')).toHaveTextContent('');
		await page.getByRole('button', { name: 'Keep' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('');
		await page.getByRole('button', { name: 'Row actions' }).first().click();
		await page.getByRole('menuitem', { name: 'Drop' }).click();
		await page.getByRole('button', { name: 'Drop' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('drop Tea');
	});
});
