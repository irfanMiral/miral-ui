import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MultiSelect from './MultiSelect.svelte';

const groups = [
	{
		label: 'Size',
		single: true,
		items: [
			{ value: 's', label: 'Small' },
			{ value: 'l', label: 'Large' }
		]
	},
	{
		label: 'Extras',
		items: [
			{ value: 'c', label: 'Cheese' },
			{ value: 'b', label: 'Bacon' }
		]
	}
];

describe('MultiSelect', () => {
	it('adds picks, and swaps them in a group that takes one', async () => {
		const changed = vi.fn();
		await render(MultiSelect, {
			groups,
			value: ['s'],
			'aria-label': 'Options',
			onValueChange: changed
		});
		await page.getByLabelText('Options').click();
		await page.getByRole('option', { name: 'Cheese' }).click();
		expect(changed).toHaveBeenLastCalledWith(['s', 'c']);
		await page.getByRole('option', { name: 'Large' }).click();
		expect(changed).toHaveBeenLastCalledWith(['c', 'l']);
		await page.getByRole('option', { name: 'Cheese' }).click();
		expect(changed).toHaveBeenLastCalledWith(['l']);
	});
});
