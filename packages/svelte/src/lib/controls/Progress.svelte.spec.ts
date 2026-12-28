import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Progress from './Progress.svelte';

describe('Progress', () => {
	it('says its name and how far it is', async () => {
		await render(Progress, { label: 'Uploading', value: 3, max: 12, text: '3 of 12' });
		const bar = page.getByRole('progressbar', { name: 'Uploading' });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '3');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '12');
		await expect.element(page.getByText('3 of 12')).toBeVisible();
	});

	it('has no value while the end is unknown', async () => {
		await render(Progress, { 'aria-label': 'Working', shape: 'ring' });
		const ring = page.getByRole('progressbar', { name: 'Working' });
		await expect.element(ring).not.toHaveAttribute('aria-valuenow');
	});

	it('fills one step for each that is done', async () => {
		await render(Progress, { label: 'Setup', shape: 'steps', value: 2, max: 5 });
		expect(document.querySelectorAll('.miral-progress-steps > span')).toHaveLength(5);
		expect(document.querySelectorAll('.miral-progress-steps > [data-done]')).toHaveLength(2);
	});
});
