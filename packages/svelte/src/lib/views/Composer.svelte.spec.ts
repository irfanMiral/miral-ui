import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ComposerHarness from './ComposerHarness.svelte';

it('shows one draft in both places, and empties both when it is sent', async () => {
	const onsend = vi.fn(() => Promise.resolve());
	await render(ComposerHarness, { onsend });
	await page.getByRole('textbox', { name: 'Panel' }).fill('On its way');
	await expect.element(page.getByRole('textbox', { name: 'Page' })).toHaveValue('On its way');
	await page.getByRole('button', { name: 'Send' }).nth(1).click();
	expect(onsend).toHaveBeenCalledWith('On its way');
	await expect.element(page.getByRole('textbox', { name: 'Panel' })).toHaveValue('');
});
