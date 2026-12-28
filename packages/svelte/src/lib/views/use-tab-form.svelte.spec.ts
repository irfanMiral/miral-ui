import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import TabFormHarness from './TabFormHarness.svelte';

describe('useTabForm', () => {
	it('gives a page its own Save and Discard in the header, and names a failure', async () => {
		const save = vi.fn().mockRejectedValue(new Error('refused'));
		await render(TabFormHarness, { save });
		const header = page.getByRole('button', { name: 'Save' });
		await expect.element(header).toBeDisabled();
		await page.getByRole('button', { name: 'Change' }).click();
		await expect.element(header).toBeEnabled();
		await header.click();
		expect(save).toHaveBeenCalledOnce();
		await page.getByRole('button', { name: 'Bar save' }).click();
		await expect.element(page.getByText('result Lines: refused')).toBeVisible();
	});
});
