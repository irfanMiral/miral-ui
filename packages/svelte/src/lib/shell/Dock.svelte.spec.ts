import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import DockHarness from './DockHarness.svelte';
import { Workbench } from '../kernel/workbench.svelte';

describe('the dock of a window', () => {
	it('has a tab and a count for each entry the app gave', async () => {
		await render(DockHarness, {});
		await expect.element(page.getByRole('tab', { name: /Talk/ })).toBeVisible();
		await expect.element(page.getByRole('tab', { name: /Files/ })).toBeVisible();
		await expect.element(page.getByText('2')).toBeVisible();
	});

	it('keeps what was typed when another entry or another tab is shown', async () => {
		await render(DockHarness, {});
		await page.getByRole('textbox', { name: 'Note' }).first().fill('call back');
		await page.getByRole('tab', { name: /Files/ }).click();
		await page.getByRole('button', { name: 'Change tab' }).click();
		await page.getByRole('tab', { name: /Talk/ }).click();
		await expect
			.element(page.getByRole('textbox', { name: 'Note' }).first())
			.toHaveValue('call back');
	});

	it('starts an entry when it is first looked at, not while the panel is closed', async () => {
		await render(DockHarness, { closed: true });
		const drawn = () => document.querySelectorAll('[data-dock] [role="tabpanel"] > *').length;
		expect(drawn()).toBe(0);
		await page.getByRole('button', { name: 'Open', exact: true }).click();
		await expect.poll(drawn).toBe(1);
		await page.getByRole('tab', { name: /Files/ }).click();
		await expect.poll(drawn).toBe(2);
	});

	it('is a pane like the others: flush, with no frame and no round corners', async () => {
		await render(DockHarness);
		const style = getComputedStyle(document.querySelector('[data-dock]')!);
		expect([style.margin, style.borderRadius, style.boxShadow]).toEqual(['0px', '0px', 'none']);
	});

	it('widens and narrows again, the button saying which', async () => {
		await render(DockHarness);
		await page.getByRole('button', { name: 'Wider' }).click();
		await expect.element(page.getByRole('button', { name: 'Narrower' })).toBeVisible();
		await page.getByRole('button', { name: 'Narrower' }).click();
		await expect.element(page.getByRole('button', { name: 'Wider' })).toBeVisible();
	});

	it('is made narrow again by Escape', async () => {
		await render(DockHarness);
		await page.getByRole('button', { name: 'Wider' }).click();
		await page.getByRole('tab', { name: /Talk/ }).click();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('button', { name: 'Wider' })).toBeVisible();
	});

	it('is empty, and so has no button to open it, until the app gives entries', () => {
		const workbench = new Workbench('dock-none', () => {}, false);
		expect(workbench.dock.entries).toHaveLength(0);
	});
});
