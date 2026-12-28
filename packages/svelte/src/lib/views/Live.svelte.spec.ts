import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LiveHarness from './LiveHarness.svelte';

const rowOf = (name: string) => page.getByRole('row', { name: new RegExp(name) }).element();

describe('live list', () => {
	it('changes one cell and keeps the row element', async () => {
		await render(LiveHarness, {});
		const before = rowOf('Alpha');
		await page.getByText('rename').click();
		await expect.element(page.getByText('Alpha 2')).toBeVisible();
		expect(rowOf('Alpha 2')).toBe(before);
	});

	it('keeps the row elements when only its own scope is read again', async () => {
		const onload = vi.fn();
		await render(LiveHarness, { onload });
		await vi.waitFor(() => expect(onload).toHaveBeenCalledTimes(1));
		const before = rowOf('Beta');
		await page.getByText('invalidate dashboard').click();
		await new Promise((r) => setTimeout(r, 100));
		expect(onload).toHaveBeenCalledTimes(1);
		await page.getByText('invalidate things').click();
		await vi.waitFor(() => expect(onload).toHaveBeenCalledTimes(2));
		expect(rowOf('Beta')).toBe(before);
	});

	it('says that rows came in and shows them on request, and strikes out removed ones', async () => {
		await render(LiveHarness, {});
		await page.getByText('arrive').click();
		await expect.element(page.getByText('1 new')).toBeVisible();
		expect(page.getByText('Gamma').elements()).toHaveLength(0);
		await page.getByRole('button', { name: 'Show' }).click();
		await expect.element(page.getByText('Gamma')).toBeVisible();
		await expect.element(page.getByText('1 new')).not.toBeInTheDocument();
	});

	it('strikes out a removed row without moving it', async () => {
		await render(LiveHarness, {});
		await expect.element(page.getByText('Beta')).toBeVisible();
		const before = rowOf('Beta');
		await page.getByText('remove').click();
		await vi.waitFor(() => expect(before.dataset.told).toBe('gone'));
		expect(before.textContent).toContain('No longer there');
		expect(rowOf('Beta')).toBe(before);
	});
});

describe('changed elsewhere', () => {
	it('keeps what is typed, takes the rest, and lets the person choose', async () => {
		await render(LiveHarness, {});
		const name = page.getByLabelText('Name');
		await name.fill('Mine');
		await page.getByText('theirs').click();
		await expect.element(page.getByLabelText('Price')).toHaveValue('9');
		await expect.element(name).toHaveValue('Mine');
		await expect.element(page.getByText('Changed elsewhere: Name')).toBeVisible();
		await page.getByRole('button', { name: 'Take theirs' }).click();
		await expect.element(name).toHaveValue('Theirs');
		await expect.element(page.getByText('Changed elsewhere: Name')).not.toBeInTheDocument();
	});
});
