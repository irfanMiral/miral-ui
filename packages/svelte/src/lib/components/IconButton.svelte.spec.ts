import { RefreshCwIcon } from '@lucide/svelte';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import IconButton from './IconButton.svelte';

const turning = () => document.querySelector('.miral-turning');

it('does not turn for a fast answer, and ends a turn it began', async () => {
	const props = { icon: RefreshCwIcon, label: 'Refresh' };
	const { rerender } = await render(IconButton, { ...props, busy: true });
	await expect.element(page.getByRole('button')).toHaveAttribute('aria-busy', 'true');
	expect(turning()).toBeNull();
	await rerender({ ...props, busy: false });
	await new Promise((done) => setTimeout(done, 300));
	expect(turning()).toBeNull();

	await rerender({ ...props, busy: true });
	await expect.poll(turning).not.toBeNull();
	await rerender({ ...props, busy: false });
	expect(turning()).not.toBeNull();
	await expect.poll(turning, { timeout: 2000 }).toBeNull();
});

it('answers a press with a whole turn and a tick, but shows no tick when it failed', async () => {
	const done = () => document.querySelector('.miral-done');
	const props = { icon: RefreshCwIcon, label: 'Refresh' };
	const { rerender } = await render(IconButton, { ...props, run: async () => true });
	await page.getByRole('button').click();
	await expect.poll(turning).not.toBeNull();
	await expect.poll(done, { timeout: 2000 }).not.toBeNull();
	await expect.poll(done, { timeout: 3000 }).toBeNull();

	await rerender({ ...props, run: async () => false });
	await page.getByRole('button').click();
	await expect.poll(turning).not.toBeNull();
	await expect.poll(turning, { timeout: 2000 }).toBeNull();
	expect(done()).toBeNull();
});
