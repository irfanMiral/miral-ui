import { page } from 'vitest/browser';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HeaderFieldHarness from './HeaderFieldHarness.svelte';
import Harness from './ToolsFoldHarness.svelte';
import '../styles/styles.css';

it('keeps the controls in one row while they fit', async () => {
	await render(Harness, { width: '600px' });
	await expect.element(page.getByRole('button', { name: 'One' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: 'Two' })).toBeVisible();
});

it('puts them behind one button when they do not fit, instead of cutting them', async () => {
	await render(Harness, { width: '220px' });
	await expect.element(page.getByText('One')).not.toBeVisible();
	await page.getByRole('button').last().click();
	await expect.element(page.getByRole('button', { name: 'One' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: 'Two' })).toBeVisible();
});

it('folds the last control first and keeps the first while it fits', async () => {
	await render(Harness, { width: '300px' });
	await expect.element(page.getByRole('button', { name: 'One' })).toBeVisible();
	await expect.element(page.getByText('Two')).not.toBeVisible();
});

it('sets the label of a field in front of it, inside the one line of the header', async () => {
	await page.viewport(1200, 800);
	await render(HeaderFieldHarness);
	const label = page.getByText('Group by').element().getBoundingClientRect();
	const input = page.getByRole('textbox').element().getBoundingClientRect();
	const bar = document.querySelector('.miral-tabheader')!.getBoundingClientRect();
	expect(label.right).toBeLessThanOrEqual(input.left);
	expect(label.top).toBeGreaterThanOrEqual(bar.top);
	expect(input.bottom).toBeLessThanOrEqual(bar.bottom);
});

it('puts the buttons of a page behind the "..." button on a phone', async () => {
	await page.viewport(390, 800);
	await render(HeaderFieldHarness);
	await expect.element(page.getByText('Read the list again')).not.toBeVisible();
	await page.getByRole('button').last().click();
	await expect.element(page.getByRole('button', { name: 'Read the list again' })).toBeVisible();
	const [title, bar] = ['h1', '.miral-tabheader'].map((at) =>
		document.querySelector(at)!.getBoundingClientRect()
	);
	expect(title.width).toBeGreaterThan(30);
	for (const button of document.querySelectorAll('.miral-tabheader button'))
		if (button.checkVisibility())
			expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(bar.right);
});
