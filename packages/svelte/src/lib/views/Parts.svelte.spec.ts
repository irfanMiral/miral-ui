import { page } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ListHarness from './ListHarness.svelte';
import PartsHarness from './PartsHarness.svelte';
import '../styles/styles.css';

beforeEach(() => page.viewport(1200, 800));
afterEach(() => page.viewport(414, 896));

describe('part: what the window does not show', () => {
	it('leaves a record tab out, and a form field with it', async () => {
		await render(PartsHarness, {});
		await expect.element(page.getByRole('tab', { name: 'General' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Recipe');
		expect(document.querySelector('[name=recipe]')).toBeNull();
		await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
	});

	it('shows a hidden tab and field again for a record that holds data there', async () => {
		await render(PartsHarness, { filled: true });
		await expect.element(page.getByRole('tab', { name: 'Recipe' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: 'Recipe text' })).toBeVisible();
		expect(document.body.textContent).not.toContain('Cooked here');
	});

	it('leaves a list column out', async () => {
		await render(ListHarness, {
			rows: [{ id: '1', name: 'Ada' }],
			wide: true,
			hideCity: true
		});
		await expect.element(page.getByRole('columnheader', { name: 'Plan' })).toBeVisible();
		await expect.element(page.getByRole('columnheader', { name: 'City' })).not.toBeInTheDocument();
	});
});
