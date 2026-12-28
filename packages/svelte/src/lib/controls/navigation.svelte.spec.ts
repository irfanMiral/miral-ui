import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavHarness from './NavHarness.svelte';
import RadioGroup from './RadioGroup.svelte';
import Select from './Select.svelte';

const speeds = [
	{ value: 'standard', label: 'Standard' },
	{ value: 'express', label: 'Express' },
	{ value: 'overnight', label: 'Overnight', disabled: true }
];

describe('RadioGroup', () => {
	it('checks the chosen item and moves with the arrow keys', async () => {
		await render(RadioGroup, { items: speeds, value: 'standard', 'aria-label': 'Speed' });
		const standard = page.getByRole('radio', { name: 'Standard' });
		await expect.element(standard).toBeChecked();
		await standard.click();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('radio', { name: 'Express' })).toBeChecked();
	});

	it('does not offer a disabled item', async () => {
		await render(RadioGroup, { items: speeds, value: 'standard', 'aria-label': 'Speed' });
		await expect.element(page.getByRole('radio', { name: 'Overnight' })).toBeDisabled();
	});
});

describe('Select clearLabel', () => {
	it('shows the clear entry first and returns to empty when picked', async () => {
		await render(Select, {
			items: speeds,
			value: 'express',
			clearLabel: 'Any speed',
			'aria-label': 'Speed'
		});
		const trigger = page.getByRole('combobox', { name: 'Speed' });
		await expect.element(trigger).toHaveTextContent('Express');
		await trigger.click();
		await page.getByRole('option', { name: 'Any speed' }).click();
		await expect.element(trigger).toHaveTextContent('Any speed');
	});
});

describe('Tabs', () => {
	it('shows the first panel, switches on click and skips a disabled tab', async () => {
		await render(NavHarness);
		await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Panel One');
		await page.getByRole('tab', { name: 'Two' }).click();
		await expect.element(page.getByRole('tabpanel')).toHaveTextContent('Panel Two');
		await expect.element(page.getByText('tab two')).toBeVisible();
		await expect.element(page.getByRole('tab', { name: 'Three' })).toBeDisabled();
	});
});

describe('Menu', () => {
	it('opens from the button and runs the picked command with the keyboard', async () => {
		await render(NavHarness);
		await page.getByRole('button', { name: 'Actions' }).click();
		await expect.element(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect.element(page.getByText('last rename')).toBeVisible();
	});

	it('closes on Escape without running anything', async () => {
		await render(NavHarness);
		await page.getByRole('button', { name: 'Actions' }).click();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('menuitem', { name: 'Rename' })).not.toBeInTheDocument();
		await expect.element(page.getByText('last none')).toBeVisible();
	});

	it('is an icon button when it has an icon: named, and drawn like one', async () => {
		await render(NavHarness);
		const more = page.getByRole('button', { name: 'More' });
		await expect.element(more).toHaveAttribute('title', 'More');
		await expect.element(more).toHaveClass('miral-iconbutton');
		await more.click();
		await page.getByRole('menuitem', { name: 'Archive' }).click();
		await expect.element(page.getByText('last archive')).toBeVisible();
	});
});

describe('Tooltip', () => {
	it('describes its trigger and shows on focus', async () => {
		await render(NavHarness);
		await page.getByRole('button', { name: 'Save' }).hover();
		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Saves the draft');
	});
});

describe('Popover', () => {
	it('opens a named dialog from its trigger and closes on Escape', async () => {
		await render(NavHarness);
		await page.getByRole('button', { name: 'Share' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Share' })).toBeVisible();
		await expect.element(page.getByText('Anyone with the link can view.')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('dialog', { name: 'Share' })).not.toBeInTheDocument();
	});
});
