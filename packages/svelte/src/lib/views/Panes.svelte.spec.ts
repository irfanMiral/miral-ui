import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PanesHarness from './PanesHarness.svelte';

describe('Panes', () => {
	it('keeps hidden tabs in the page and opens the one with a wrong field', async () => {
		await render(PanesHarness);
		const hidden = document.querySelector<HTMLInputElement>('input[aria-label="second"]');
		expect(hidden).not.toBeNull();

		hidden!.checkValidity();

		await expect.element(page.getByRole('textbox', { name: 'second' })).toBeVisible();
	});

	it('draws head tools in place outside a record page', async () => {
		await render(PanesHarness);
		await expect.element(page.getByRole('button', { name: 'Tool' })).toBeVisible();
	});
});
