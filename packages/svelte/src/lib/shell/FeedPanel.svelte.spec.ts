import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import FeedPanel from './FeedPanel.svelte';

const rows = Array.from({ length: 60 }, (_, i) => ({
	id: String(i),
	at: '10:00',
	text: `Line ${i}`
}));

describe('FeedPanel', () => {
	it('asks for older lines only when its end is reached', async () => {
		const more = vi.fn();
		const { container } = await render(FeedPanel, { rows, empty: 'Nothing', more });
		const list = container.querySelector('ul')!;
		const box = list.parentElement!;
		box.style.height = '200px';
		await expect.element(page.getByText('Line 0', { exact: true })).toBeVisible();
		await new Promise((done) => setTimeout(done, 100));
		more.mockClear();
		await new Promise((done) => setTimeout(done, 100));
		expect(more).not.toHaveBeenCalled();
		list.scrollTop = list.scrollHeight;
		await vi.waitFor(() => expect(more).toHaveBeenCalled());
	});

	it('gives the text the whole width of a narrow panel, above its time and actions', async () => {
		const { container } = await render(FeedPanel, {
			rows: [{ ...rows[0], open: { label: 'Open', run: () => {} } }],
			empty: 'Nothing'
		});
		const line = container.querySelector('li')!;
		const [time, text] = [line.querySelector('time')!, line.querySelector('span')!];
		const top = (e: Element) => e.getBoundingClientRect().top;
		container.style.width = '360px';
		await vi.waitFor(() => expect(top(text)).toBeLessThan(top(time)));
		expect(text.getBoundingClientRect().width).toBeGreaterThan(300);
		container.style.width = '900px';
		await vi.waitFor(() => expect(Math.abs(top(text) - top(time))).toBeLessThan(4));
	});
});
