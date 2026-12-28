import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PageHarness from './PageHarness.svelte';

it('is the tab header and the content, with no row of tabs of its own', async () => {
	await render(PageHarness, {});
	await expect.element(page.getByRole('heading', { name: 'Matching' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: 'This month' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: 'Read list' })).toBeVisible();
	await expect.element(page.getByText('Report content')).toBeVisible();
	expect(document.querySelector('[role=tablist]')).toBeNull();
});
