import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import PictureAdd from './PictureAdd.svelte';

const labels = {
	add: 'Add',
	drop: 'Drop files here or press Add',
	upload: 'Upload',
	fromFiles: 'From files',
	byLink: 'By link',
	address: 'Address',
	apply: 'Use',
	close: 'Close'
};

describe('PictureAdd', () => {
	it('is one Add button in a drop area, with the choices in its menu', async () => {
		const onlink = vi.fn();
		await render(PictureAdd, { labels, onfile: vi.fn(), onlink, onfiles: vi.fn() });
		await expect.element(page.getByText('Drop files here or press Add')).toBeVisible();
		await page.getByRole('button', { name: 'Add' }).click();
		await expect.element(page.getByRole('menuitem', { name: 'Upload' })).toBeVisible();
		await expect.element(page.getByRole('menuitem', { name: 'From files' })).toBeVisible();
		await page.getByRole('menuitem', { name: 'By link' }).click();
		await page.getByRole('textbox', { name: 'Address' }).fill('https://example.com/a.png');
		await page.getByRole('button', { name: 'Use' }).click();
		expect(onlink).toHaveBeenCalledWith('https://example.com/a.png');
	});

	it('is a slim row when pictures are already there', async () => {
		await render(PictureAdd, { labels, compact: true, onfile: vi.fn(), onlink: vi.fn() });
		const area = page.getByRole('group', { name: 'Add' }).element();
		expect(area.querySelector('svg.size-6')).toBeNull();
		expect(area.getBoundingClientRect().height).toBeLessThan(70);
		await expect.element(page.getByRole('button', { name: 'Add' })).toBeVisible();
	});

	it('takes files dropped on it', async () => {
		const onfile = vi.fn();
		await render(PictureAdd, { labels, onfile, onlink: vi.fn() });
		const area = document.querySelector('[role=group]')!;
		const data = new DataTransfer();
		data.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
		area.dispatchEvent(
			new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true })
		);
		expect(onfile).toHaveBeenCalledTimes(1);
		await page.getByRole('button', { name: 'Add' }).click();
		await expect
			.element(page.getByRole('menuitem', { name: 'From files' }))
			.not.toBeInTheDocument();
	});
});
