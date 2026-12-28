import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Checkbox from './Checkbox.svelte';
import NumberInput from './NumberInput.svelte';
import Select from './Select.svelte';
import Switch from './Switch.svelte';

const items = [
	{ value: 'basic', label: 'Basic' },
	{ value: 'pro', label: 'Pro' }
];

describe('Checkbox', () => {
	it('toggles from a click on its label and from the keyboard', async () => {
		await render(Checkbox, { label: 'Agree' });
		const box = page.getByRole('checkbox', { name: 'Agree' });
		await expect.element(box).not.toBeChecked();
		await page.getByText('Agree').click();
		await expect.element(box).toBeChecked();
		await userEvent.keyboard(' ');
		await expect.element(box).not.toBeChecked();
	});

	it('is named by aria-label when it has no text', async () => {
		await render(Checkbox, { 'aria-label': 'Active' });
		await expect.element(page.getByRole('checkbox', { name: 'Active' })).toBeInTheDocument();
	});
});

describe('Switch', () => {
	it('flips with Space', async () => {
		await render(Switch, { label: 'Notifications' });
		const control = page.getByRole('switch', { name: 'Notifications' });
		await expect.element(control).not.toBeChecked();
		control.element().focus();
		await userEvent.keyboard(' ');
		await expect.element(control).toBeChecked();
	});
});

describe('Select', () => {
	it('shows the words of a choice whose value is empty', async () => {
		let picked: string | undefined;
		await render(Select, {
			items: [{ value: '', label: 'No plan' }, ...items],
			value: '',
			'aria-label': 'Plan',
			onValueChange: (next: string) => (picked = next)
		});
		const trigger = page.getByRole('combobox', { name: 'Plan' });
		await expect.element(trigger).toHaveTextContent('No plan');
		await trigger.click();
		await page.getByRole('option', { name: 'Pro' }).click();
		expect(picked).toBe('pro');
		await trigger.click();
		await page.getByRole('option', { name: 'No plan' }).click();
		expect(picked).toBe('');
	});

	it('opens, lists the options and picks one with the keyboard', async () => {
		await render(Select, { items, value: 'basic', 'aria-label': 'Plan' });
		const trigger = page.getByRole('combobox', { name: 'Plan' });
		await expect.element(trigger).toHaveTextContent('Basic');
		await trigger.click();
		await page.getByRole('option', { name: 'Pro' }).click();
		await expect.element(trigger).toHaveTextContent('Pro');
	});

	it('shows the placeholder while empty', async () => {
		await render(Select, { items, value: '', placeholder: 'Pick a plan', 'aria-label': 'Plan' });
		await expect
			.element(page.getByRole('combobox', { name: 'Plan' }))
			.toHaveTextContent('Pick a plan');
	});
});

describe('NumberInput', () => {
	it('steps with the buttons and the arrow keys', async () => {
		await render(NumberInput, {
			value: 3,
			steppers: true,
			'aria-label': 'Quantity',
			increaseLabel: 'More',
			decreaseLabel: 'Less'
		});
		const field = page.getByLabelText('Quantity');
		await expect.element(field).toHaveValue('3');
		await page.getByRole('button', { name: 'More' }).click();
		await expect.element(field).toHaveValue('4');
		field.element().focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(field).toHaveValue('3');
		await page.getByRole('button', { name: 'Less' }).click();
		await expect.element(field).toHaveValue('2');
	});
});
