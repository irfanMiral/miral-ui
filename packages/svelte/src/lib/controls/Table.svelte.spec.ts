import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Table from './Table.svelte';
import TableHarness from './TableHarness.svelte';
import '../styles/styles.css';

const rows = [
	{ id: 'cash', name: 'Cash', paid: 1200 },
	{ id: 'card', name: 'Card', paid: 3400 }
];

describe('Table', () => {
	it('is a named table with column headers and a row per record', async () => {
		await render(TableHarness, { rows });
		await expect.element(page.getByRole('table', { name: 'Payments' })).toBeVisible();
		await expect.element(page.getByRole('columnheader', { name: 'Method' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Card' })).toBeVisible();
		expect(page.getByRole('row').elements()).toHaveLength(2 + 1 + 1);
	});

	it('shows totals in a footer row aligned like the column', async () => {
		await render(TableHarness, { rows });
		await expect
			.element(page.getByRole('cell', { name: '4600' }))
			.toHaveAttribute('data-align', 'end');
	});

	it('scrolls its rows, not the pane, and keeps the head and the totals in view', async () => {
		await page.viewport(1000, 800);
		const many = Array.from({ length: 60 }, (_, i) => ({ id: `${i}`, name: `Way ${i}`, paid: i }));
		await render(TableHarness, { rows: many, height: 400 });
		const table = page.getByRole('table').element();
		const box = table.parentElement!;
		const pane = box.closest('.miral-page')!;
		await expect.poll(() => pane.scrollHeight - pane.clientHeight).toBe(0);
		expect(box.scrollHeight).toBeGreaterThan(box.clientHeight);
		box.scrollTop = 500;
		await expect
			.poll(() => table.querySelector('thead')!.getBoundingClientRect().top)
			.toBeCloseTo(box.getBoundingClientRect().top, 0);
		expect(table.querySelector('tfoot')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			box.getBoundingClientRect().bottom + 1
		);
	});

	it('leaves the scrolling to the pane where too few rows would be left', async () => {
		await page.viewport(1000, 800);
		const many = Array.from({ length: 60 }, (_, i) => ({ id: `${i}`, name: `Way ${i}`, paid: i }));
		await render(TableHarness, { rows: many, height: 150 });
		const box = page.getByRole('table').element().parentElement!;
		await expect.poll(() => box.clientHeight).toBe(box.scrollHeight);
	});

	it('puts the columns of a record under its name in a narrow place', async () => {
		await page.viewport(360, 800);
		const columns = ['Order', 'Created', 'Payment', 'Status'].map((header) => ({
			id: header,
			header,
			value: () => `${header} of a long record`
		}));
		await render(Table, {
			rows: [{ id: '1' }],
			rowKey: () => '1',
			label: 'Orders',
			empty: '',
			columns
		});
		const box = page.getByRole('table').element().parentElement!;
		expect(box.scrollWidth).toBe(box.clientWidth);
		const [name, created] = [...box.querySelectorAll('td')];
		expect(created.getBoundingClientRect().top).toBeGreaterThan(
			name.getBoundingClientRect().bottom - 1
		);
		await expect.element(page.getByRole('cell', { name: /Status of a long/ })).toBeVisible();
	});

	it('shows the empty text and no totals when there are no rows', async () => {
		await render(TableHarness, { rows: [] });
		await expect.element(page.getByText('None')).toBeVisible();
		expect(page.getByRole('cell', { name: '4600' }).elements()).toHaveLength(0);
	});

	it('opens what is under a row with its button, which says whether it is open', async () => {
		await render(TableHarness, { rows, under: true });
		const button = page.getByRole('button', { name: 'Show' }).first();
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText('Under Cash')).not.toBeInTheDocument();
		await button.click();
		await expect.element(page.getByText('Under Cash')).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Hide' }))
			.toHaveAttribute('aria-expanded', 'true');
		await page.getByRole('button', { name: 'Hide' }).click();
		await expect.element(page.getByText('Under Cash')).not.toBeInTheDocument();
	});

	it('opens a row from the keyboard', async () => {
		await render(TableHarness, { rows, under: true });
		page.getByRole('button', { name: 'Show' }).first().element().focus();
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByText('Under Cash')).toBeVisible();
	});
});
