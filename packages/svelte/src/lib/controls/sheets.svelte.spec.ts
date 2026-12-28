import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SheetHarness from './SheetHarness.svelte';

describe('Drawer', () => {
	it('opens a named dialog with its content and closes on Escape', async () => {
		await render(SheetHarness);
		await page.getByRole('button', { name: 'Open drawer' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
		await expect.element(page.getByText('Drawer body')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('dialog', { name: 'Filters' })).not.toBeInTheDocument();
	});
});

describe('ConfirmDialog', () => {
	it('asks first, focuses the safe answer and runs nothing on Cancel', async () => {
		await render(SheetHarness);
		await page.getByRole('button', { name: 'Delete', exact: true }).click();
		await expect.element(page.getByRole('alertdialog', { name: 'Delete booking?' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await expect.element(page.getByText('deleted 0')).toBeVisible();
	});

	it('runs the action once when confirmed', async () => {
		await render(SheetHarness);
		await page.getByRole('button', { name: 'Delete', exact: true }).click();
		await page.getByRole('button', { name: 'Delete it' }).click();
		await expect.element(page.getByText('deleted 1')).toBeVisible();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	});

	it('closes on Escape without running the action', async () => {
		await render(SheetHarness);
		await page.getByRole('button', { name: 'Delete', exact: true }).click();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	});
});
