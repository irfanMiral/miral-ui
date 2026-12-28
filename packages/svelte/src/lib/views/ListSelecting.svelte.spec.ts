import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PictureGrid from '../components/PictureGrid.svelte';
import ListHarness from './ListHarness.svelte';
import '../styles/styles.css';

afterEach(() => page.viewport(414, 896));

const rows = [
	{ id: 'a', name: 'Alpha' },
	{ id: 'b', name: 'Beta' }
];

async function tick(name: string) {
	await page.getByRole('row', { name: new RegExp(name) }).hover();
	await page.getByRole('checkbox', { name }).click();
}

describe('ticked rows', () => {
	it('leave only the count, the actions and Clear in the header, and bring the rest back', async () => {
		await page.viewport(1100, 800);
		await render(ListHarness, { rows, onbulk: vi.fn(), phone: true });
		const header = document.querySelector<HTMLElement>('.miral-tabheader')!;
		expect(header.querySelector('h1')).not.toBeNull();
		await expect.element(page.getByRole('button', { name: 'New order' })).toBeVisible();
		await tick('Beta');
		await expect.element(page.getByText('1 selected').first()).toBeVisible();
		expect(header.querySelector('h1')).toBeNull();
		expect(header.querySelector('[aria-label="New order"]')).toBeNull();
		expect(header.textContent).not.toContain('Filter');
		await page.getByRole('button', { name: 'Clear' }).click();
		await vi.waitFor(() => expect(header.querySelector('h1')).not.toBeNull());
		await expect.element(page.getByRole('button', { name: 'New order' })).toBeVisible();
	});

	it('shows Clear as an icon with its name when the bar is narrow', async () => {
		await page.viewport(390, 800);
		await render(ListHarness, { rows, onbulk: vi.fn(), phone: true });
		await tick('Beta');
		const clear = page.getByRole('button', { name: 'Clear' });
		await expect.element(clear).toBeVisible();
		expect(clear.element().textContent?.trim()).toBe('');
		const header = document.querySelector<HTMLElement>('.miral-tabheader')!;
		expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
	});
});

describe('buttons of a row', () => {
	it('are three controls at most: two buttons and a menu with the rest', async () => {
		await page.viewport(1100, 800);
		await render(ListHarness, {
			rows,
			actions: ['One', 'Two', 'Three', 'Four', 'Five'],
			onaction: vi.fn()
		});
		await page.getByRole('row', { name: /Alpha/ }).hover();
		const tools = document.querySelector<HTMLElement>('[data-tools]')!;
		const buttons = tools.querySelectorAll('button');
		expect(buttons.length).toBe(3);
		expect([...buttons].slice(0, 2).map((b) => b.getAttribute('aria-label'))).toEqual([
			'One',
			'Two'
		]);
		expect(buttons[2].getAttribute('aria-label')).toBe('Row actions');
	});
});

describe('a picture that cannot be loaded', () => {
	it('shows the letters of its name, no broken picture', async () => {
		await render(PictureGrid, {
			items: [{ id: 'p', src: 'data:image/png;base64,AAAA', alt: 'Ace Attorney' }]
		});
		await expect.element(page.getByText('AA')).toBeVisible();
		await vi.waitFor(() => expect(document.querySelector('img')).toBeNull());
		const box = document.querySelector('li div')!.getBoundingClientRect();
		expect(box.height).toBeLessThan(120);
	});
});
