import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import StageHarness from './StageHarness.svelte';

const frameOf = () => page.getByTitle('The store').element() as HTMLIFrameElement;

describe('StageView', () => {
	it('shows a wide screen smaller instead of cutting it', async () => {
		await render(StageHarness, { onmessage: vi.fn() });
		await vi.waitFor(() => {
			const box = frameOf().getBoundingClientRect();
			expect(frameOf().clientWidth).toBe(1400);
			// Without the stylesheet the browser draws its own border of 2 pixels around a frame.
			expect(box.width).toBeLessThanOrEqual(702);
		});
		await page.getByRole('radio', { name: 'Phone' }).click();
		await vi.waitFor(() => expect(frameOf().clientWidth).toBe(390));
	});

	it('hears its own page only, and speaks to it', async () => {
		const onmessage = vi.fn();
		await render(StageHarness, { onmessage });
		window.postMessage('from elsewhere', location.origin);
		const inside = frameOf().contentWindow!;
		const got = vi.fn();
		inside.addEventListener('message', (event: MessageEvent<unknown>) => {
			got(event.data);
		});
		await page.getByRole('button', { name: 'Refresh' }).click();
		await vi.waitFor(() => expect(got).toHaveBeenCalledWith('refresh'));
		expect(onmessage).not.toHaveBeenCalled();
	});
});
