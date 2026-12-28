import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PrintSheet from './PrintSheet.svelte';
import QrGrid from '../components/QrGrid.svelte';

describe('QrGrid', () => {
	it('draws a named code for every card', async () => {
		await render(QrGrid, {
			items: [{ id: '1', value: 'https://example.com/t/1', title: 'Table 1', text: 'Garden' }]
		});
		const code = page.getByRole('img', { name: 'Table 1' });
		await expect.element(code).toBeVisible();
		expect(code.element().querySelector('.miral-qr-ink')?.getAttribute('d')).toMatch(/^M4 4h1/);
		await expect.element(page.getByText('Garden')).toBeVisible();
	});
});

describe('PrintSheet', () => {
	it('marks itself for paper and names its page size', async () => {
		const children = createRawSnippet(() => ({ render: () => '<p>Invoice 7</p>' }));
		await render(PrintSheet, { children, paper: { width: 50, height: 30 } });
		const sheet = document.querySelector('.miral-sheet') as HTMLElement;
		expect(sheet.hasAttribute('data-print')).toBe(true);
		expect(sheet.style.getPropertyValue('page')).toBe('miral-50x30');
		const css = [...document.querySelectorAll('style')].map((one) => one.textContent).join('');
		expect(css).toContain('size: 50mm 30mm');
	});

	it('is an A4 sheet unless told otherwise and holds what it is given', async () => {
		const children = createRawSnippet(() => ({ render: () => '<p>Tags</p>' }));
		await render(PrintSheet, { children });
		const sheet = document.querySelector('.miral-sheet') as HTMLElement;
		expect(sheet.style.getPropertyValue('page')).toBe('miral-a4');
		expect(sheet.textContent).toBe('Tags');
	});
});
