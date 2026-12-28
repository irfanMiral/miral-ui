import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import DatePicker from './DatePicker.svelte';
import DateRangePicker from './DateRangePicker.svelte';
import SegmentedControl from './SegmentedControl.svelte';

const labels = { open: 'Open calendar', previous: 'Previous month', next: 'Next month' };

describe('DatePicker', () => {
	it('gives the day that was pressed in the calendar', async () => {
		const onValueChange = vi.fn();
		await render(DatePicker, { value: '2026-10-16', labels, 'aria-label': 'Due', onValueChange });
		await page.getByRole('button', { name: 'Open calendar' }).click();
		await page.getByRole('gridcell', { name: /October 20/ }).click();
		expect(onValueChange).toHaveBeenCalledWith('2026-10-20');
	});

	it('gives an empty text when the field is cleared', async () => {
		const onValueChange = vi.fn();
		await render(DatePicker, { value: '2026-10-16', labels, 'aria-label': 'Due', onValueChange });
		await page.getByRole('textbox', { name: 'Due' }).fill('');
		await userEvent.keyboard('{Enter}');
		expect(onValueChange).toHaveBeenLastCalledWith('');
	});
});

describe('DateRangePicker', () => {
	const props = {
		labels: { ...labels, from: 'From', to: 'To' },
		presets: [
			{ id: 'week', label: 'This week', value: ['2026-10-12', '2026-10-16'] as [string, string] }
		]
	};

	it('changes only when both ends are picked', async () => {
		const onValueChange = vi.fn();
		await render(DateRangePicker, { ...props, value: ['2026-10-01', '2026-10-02'], onValueChange });
		await page.getByRole('button', { name: 'Open calendar' }).click();
		await page.getByRole('gridcell', { name: /October 20/ }).click();
		expect(onValueChange).not.toHaveBeenCalled();
		await page.getByRole('gridcell', { name: /October 23/ }).click();
		expect(onValueChange).toHaveBeenCalledWith(['2026-10-20', '2026-10-23']);
	});

	it('takes a preset with one press and marks it', async () => {
		const onValueChange = vi.fn();
		await render(DateRangePicker, { ...props, onValueChange });
		const preset = page.getByRole('button', { name: 'This week' });
		await preset.click();
		expect(onValueChange).toHaveBeenCalledWith(['2026-10-12', '2026-10-16']);
		await expect.element(preset).toHaveAttribute('aria-pressed', 'true');
	});
});

describe('SegmentedControl', () => {
	it('changes with a press and with the arrow keys', async () => {
		await render(SegmentedControl, {
			'aria-label': 'Measure',
			value: 'sales',
			items: [
				{ value: 'sales', label: 'Sales' },
				{ value: 'orders', label: 'Orders' }
			]
		});
		await page.getByRole('radio', { name: 'Orders' }).click();
		await expect.element(page.getByRole('radio', { name: 'Orders' })).toBeChecked();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(page.getByRole('radio', { name: 'Sales' })).toBeChecked();
	});
});
