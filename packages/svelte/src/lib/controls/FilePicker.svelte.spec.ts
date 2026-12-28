import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import FilePicker from './FilePicker.svelte';

describe('FilePicker', () => {
	it('hands over the file and shows its name', async () => {
		const onpick = vi.fn<(file: File) => void>();
		const { container } = await render(FilePicker, { label: 'Choose', showName: true, onpick });
		await expect.element(page.getByRole('button', { name: 'Choose' })).toBeVisible();
		const input = container.querySelector('input')!;
		await userEvent.upload(input, new File(['a'], 'prices.csv', { type: 'text/csv' }));
		expect(onpick.mock.calls[0][0].name).toBe('prices.csv');
		await expect.element(page.getByText('prices.csv')).toBeVisible();
	});
});
