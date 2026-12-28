import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import StatusLiveHarness from './StatusLiveHarness.svelte';

const dot = () => document.querySelector('[data-live]')!;

describe('the live state in the status bar', () => {
	it('shows the word and the colour of each state as the connection changes', async () => {
		await render(StatusLiveHarness, {});
		await expect.element(page.getByText('Connecting')).toBeVisible();
		expect(dot().getAttribute('data-live')).toBe('connecting');
		expect(dot().querySelector('.bg-warning')).not.toBeNull();
		await page.getByText('go live').click();
		await expect.element(page.getByText('Live', { exact: true })).toBeVisible();
		expect(dot().querySelector('.bg-success')).not.toBeNull();
		await page.getByText('pause').click();
		await expect.element(page.getByText('Paused')).toBeVisible();
		expect(dot().querySelector('.bg-muted-foreground')).not.toBeNull();
	});
});
