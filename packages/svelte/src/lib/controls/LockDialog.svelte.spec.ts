import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import LockHarness from './LockHarness.svelte';

describe('LockDialog and PasswordInput', () => {
	it('stays until the app opens the page again', async () => {
		await render(LockHarness);
		const dialog = page.getByRole('dialog', { name: 'Sign in again' });
		await expect.element(dialog).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog).toBeVisible();
		await page.getByRole('button', { name: 'Go on' }).click();
		await expect.element(dialog).not.toBeInTheDocument();
	});

	it('shows what was typed when asked to', async () => {
		await render(LockHarness);
		const field = page.getByLabelText('Password', { exact: true });
		await field.fill('secret');
		await expect.element(field).toHaveAttribute('type', 'password');
		await page.getByRole('button', { name: 'Show password' }).click();
		await expect.element(field).toHaveAttribute('type', 'text');
		await expect.element(page.getByText('typed secret')).toBeInTheDocument();
	});
});
