import { ExternalLinkIcon } from '@lucide/svelte';
import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RecordHarness from './RecordHarness.svelte';
import RecordTabListSwapHarness from './RecordTabListSwapHarness.svelte';
import RecordTabSwapHarness from './RecordTabSwapHarness.svelte';
import RecordView from './RecordView.svelte';
import '../styles/styles.css';

/** What is hard to take back waits in the menu. */
async function askToClose() {
	await page.getByRole('button', { name: 'Actions' }).click();
	await page.getByRole('menuitem', { name: 'Close account' }).click();
}

beforeEach(() => page.viewport(1200, 800));
afterEach(() => page.viewport(414, 896));

describe('RecordView actions', () => {
	it('runs an action without a question straight away', async () => {
		const note = vi.fn();
		await render(RecordHarness, { close: vi.fn(), note });
		await page.getByRole('button', { name: 'Add note' }).click();
		expect(note).toHaveBeenCalledTimes(1);
	});

	it('draws an action that has an icon as a tool', async () => {
		const run = vi.fn();
		const actions = [{ id: 'see', label: 'Open', icon: ExternalLinkIcon, run }];
		await render(RecordView, { title: 'Order 7', actions });
		const button = page.getByRole('button', { name: 'Open' });
		await expect.element(button).toHaveClass('miral-iconbutton');
		await button.click();
		expect(run).toHaveBeenCalledOnce();
	});

	it('opens a menu for an action with choices', async () => {
		const run = vi.fn();
		const actions = [
			{
				id: 'later',
				label: 'Later',
				run: vi.fn(),
				choices: [{ id: 'day', label: 'Tomorrow', run }]
			}
		];
		await render(RecordView, { title: 'Order 7', actions });
		await page.getByRole('button', { name: 'Later' }).click();
		await page.getByRole('menuitem', { name: 'Tomorrow' }).click();
		expect(run).toHaveBeenCalledOnce();
	});

	it('asks first and runs only after the yes', async () => {
		const close = vi.fn();
		await render(RecordHarness, { close, note: vi.fn() });
		await askToClose();
		const dialog = page.getByRole('alertdialog');
		await expect.element(dialog.getByText('Closes the account for good.')).toBeVisible();
		expect(close).not.toHaveBeenCalled();
		await dialog.getByRole('button', { name: 'Close account' }).click();
		expect(close).toHaveBeenCalledTimes(1);
	});

	it('does nothing on Escape or on the no', async () => {
		const close = vi.fn();
		await render(RecordHarness, { close, note: vi.fn() });
		await askToClose();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		await askToClose();
		await page.getByRole('button', { name: 'Keep it' }).click();
		expect(close).not.toHaveBeenCalled();
	});

	it('marks the confirming button for agents', async () => {
		await render(RecordHarness, { close: vi.fn(), note: vi.fn() });
		await askToClose();
		await expect
			.element(page.getByRole('alertdialog').getByRole('button', { name: 'Close account' }))
			.toHaveAttribute('data-agent-confirm', 'Closes the account for good.');
	});

	it('shows its facts whole on the page at any width, never in the header, and leaves out empty ones', async () => {
		await render(RecordHarness, { close: vi.fn(), note: vi.fn() });
		for (const width of [1200, 390]) {
			await page.viewport(width, 800);
			const value = page
				.getByText('A bank account with a very long name', { exact: false })
				.element() as HTMLElement;
			await expect.element(value).toBeVisible();
			expect(value.scrollWidth).toBeLessThanOrEqual(value.clientWidth);
			expect(value.closest('.miral-tabheader')).toBeNull();
		}
		expect(page.getByText('Reference').elements()).toHaveLength(0);
	});

	it('keeps its header in view: only what is under it scrolls', async () => {
		await render(RecordHarness, { close: vi.fn(), note: vi.fn(), tall: true });
		const title = page.getByRole('heading', { name: 'Northwind Cafe' }).element();
		const pane = title.closest('.miral-page')!;
		const under = pane.querySelector('.miral-scroll')!;
		expect(pane.scrollHeight).toBeLessThanOrEqual(pane.clientHeight + 1);
		const before = title.getBoundingClientRect().top;
		under.scrollTop = 400;
		expect(under.scrollTop).toBe(400);
		expect(title.getBoundingClientRect().top).toBe(before);
	});

	it('switches repeatedly between tabs with different form bars without crashing', async () => {
		const onerror = vi.fn();
		await render(RecordTabSwapHarness, { onerror });
		for (const width of [1200, 390]) {
			await page.viewport(width, 800);
			await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
			for (const name of ['Store', 'Product', 'Store', 'History', 'Store', 'Product']) {
				await page.getByRole('tab', { name }).click();
				if (name === 'Product') {
					await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
				} else if (name === 'Store') {
					await expect.element(page.getByRole('textbox', { name: 'Summary' })).toBeVisible();
				} else {
					await expect.element(page.getByText('History entries', { exact: true })).toBeVisible();
				}
			}
		}
		expect(onerror).not.toHaveBeenCalled();
	});

	it('switches repeatedly between a real form tab and list tabs that load by promise', async () => {
		const onerror = vi.fn();
		await render(RecordTabListSwapHarness, { onerror });
		await expect.element(page.getByRole('button', { name: 'Apply' })).toBeVisible();
		for (let round = 0; round < 8; round++) {
			for (const name of ['Lines', 'Details', 'Usage']) {
				await page.getByRole('tab', { name }).click();
			}
		}
		await page.getByRole('tab', { name: 'Details' }).click();
		await expect.element(page.getByRole('button', { name: 'Apply' })).toBeVisible();
		expect(onerror).not.toHaveBeenCalled();
	});
});
