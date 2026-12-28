import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import SectionHarness from './SectionHarness.svelte';
import SectionTableHarness from './SectionTableHarness.svelte';

describe('Section folded', () => {
	it('starts closed and opens from its heading', async () => {
		await render(SectionHarness);
		const details = document.querySelector('details') as HTMLDetailsElement;
		expect(details.open).toBe(false);
		await page.getByText('Texts').click();
		expect(details.open).toBe(true);
		await expect.element(page.getByText('Terms of sale')).toBeVisible();
	});
});

describe('Table at the end of a card', () => {
	it('has no line under its last row, but under the first', async () => {
		await render(SectionTableHarness);
		const cells = [...document.querySelectorAll('tbody td')];
		const line = (cell: Element) => getComputedStyle(cell).borderBottomWidth;
		expect(line(cells[0])).toBe('1px');
		expect(line(cells[cells.length - 1])).toBe('0px');
	});
});
