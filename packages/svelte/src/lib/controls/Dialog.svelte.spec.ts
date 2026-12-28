import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import Dialog from './Dialog.svelte';
import DialogHarness from './DialogHarness.svelte';

describe('Dialog', () => {
	it('is hidden until opened, then shows its title and content', async () => {
		await render(DialogHarness);
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Open' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Confirm' })).toBeVisible();
		await expect.element(page.getByText('Are you sure?')).toBeVisible();
	});

	it('has a wide size that still fits a phone', async () => {
		await page.viewport(1280, 720);
		await render(Dialog, {
			open: true,
			title: 'Lines',
			size: 'wide',
			children: createRawSnippet(() => ({ render: () => '<p>Text</p>' }))
		});
		const width = () => page.getByRole('dialog').element().getBoundingClientRect().width;
		await expect.poll(width).toBeGreaterThan(800);
		await page.viewport(390, 700);
		await expect.poll(width).toBeLessThan(390);
		await page.viewport(414, 896);
	});

	it('closes from the footer action and reports it', async () => {
		await render(DialogHarness);
		await page.getByRole('button', { name: 'Open' }).click();
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByText('closed 1 times')).toBeVisible();
	});
});
