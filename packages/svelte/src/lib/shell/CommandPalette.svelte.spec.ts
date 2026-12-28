import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PaletteHarness from './PaletteHarness.svelte';

describe('CommandPalette', () => {
	it('is a named dialog with the search focused', async () => {
		await render(PaletteHarness, { onrun: vi.fn() });
		await expect.element(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
		await expect.element(page.getByRole('combobox', { name: 'Command palette' })).toHaveFocus();
	});

	it('searches the open page when it has a search, and leaves with Backspace', async () => {
		const onsearch = vi.fn();
		await render(PaletteHarness, { onrun: vi.fn(), onsearch });
		await expect.element(page.getByRole('searchbox', { name: 'Search in Products' })).toHaveFocus();
		await userEvent.keyboard('tea');
		await vi.waitFor(() => expect(onsearch).toHaveBeenCalledWith('tea'));
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByText('palette closed')).toBeVisible();
	});

	it('Backspace on an empty page search turns it into the page finder', async () => {
		await render(PaletteHarness, { onrun: vi.fn(), onsearch: vi.fn() });
		await userEvent.keyboard('{Backspace}');
		await expect.element(page.getByRole('combobox', { name: 'Command palette' })).toBeVisible();
	});

	it('filters by label and by keyword', async () => {
		await render(PaletteHarness, { onrun: vi.fn() });
		await userEvent.keyboard('sales');
		await expect.element(page.getByRole('option', { name: /Open orders/ })).toBeVisible();
		await expect
			.element(page.getByRole('option', { name: /Open products/ }))
			.not.toBeInTheDocument();
	});

	it('shows the empty text when nothing matches', async () => {
		await render(PaletteHarness, { onrun: vi.fn() });
		await userEvent.keyboard('zzzz');
		await expect.element(page.getByText('No match')).toBeVisible();
	});

	it('runs the highlighted command with Enter and closes', async () => {
		const onrun = vi.fn();
		await render(PaletteHarness, { onrun });
		await userEvent.keyboard('products{Enter}');
		await vi.waitFor(() => expect(onrun).toHaveBeenCalledWith('products'));
		await expect.element(page.getByText('palette closed')).toBeInTheDocument();
	});

	it('closes on Escape without running anything', async () => {
		const onrun = vi.fn();
		await render(PaletteHarness, { onrun });
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByText('palette closed')).toBeInTheDocument();
		expect(onrun).not.toHaveBeenCalled();
	});
});
