import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RichTextHarness from './RichTextHarness.svelte';
import { readMarkdown, safeAddress, writeMarkdown } from './rich-markdown';

const box = () => page.getByRole('textbox', { name: 'Description' });
const kept = () => page.getByTestId('value').element().textContent;
const press = (name: string) => page.getByRole('button', { name }).click();

describe('RichText', () => {
	it('shows formatting instead of its marks, and leaves an untouched text alone', async () => {
		const start = '## Title\nSome **bold** words\n\n* one\n* two';
		await render(RichTextHarness, { start });
		await expect.element(box()).toBeVisible();
		expect(box().element().querySelector('strong')?.textContent).toBe('bold');
		expect(box().element().querySelector('h2')?.textContent).toBe('Title');
		expect(box().element().querySelectorAll('li')).toHaveLength(2);
		expect(box().element().textContent).not.toContain('*');
		expect(kept()).toBe(start);
	});

	it('makes the selection bold, and gives the first text back when that is undone', async () => {
		await render(RichTextHarness, { start: 'Tea * and coffee' });
		await box().click();
		await userEvent.keyboard('{Control>}a{/Control}');
		await press('Bold');
		expect(kept()).toBe('**Tea \\* and coffee**');
		await expect.element(box()).toHaveFocus();
		await press('Bold');
		expect(kept()).toBe('Tea * and coffee');
	});

	it('does not scroll the text when a tool is used', async () => {
		const start = Array.from({ length: 80 }, (_, i) => `Line ${i}`).join('\n\n');
		await render(RichTextHarness, { start });
		await expect.element(box()).toBeVisible();
		const el = box().element() as HTMLElement;
		Object.assign(el.style, { maxHeight: '200px', overflow: 'auto' });
		el.focus();
		getSelection()?.selectAllChildren(el.querySelectorAll('p')[3]);
		await new Promise((r) => setTimeout(r, 50));
		const before = el.scrollTop;
		await press('Bold');
		expect(el.scrollTop).toBe(before);
		expect(kept()).toContain('**Line 3**');
	});

	it('switches a line between list kinds and back', async () => {
		await render(RichTextHarness, { start: 'Tea' });
		await box().click();
		await press('Bullets');
		expect(kept()).toBe('- Tea');
		await press('Numbers');
		expect(kept()).toBe('1. Tea');
		await press('Numbers');
		expect(kept()).toBe('Tea');
	});

	it('sets a link, and refuses an address that could run a script', async () => {
		await render(RichTextHarness, { start: 'Tea' });
		await box().click();
		await userEvent.keyboard('{Control>}a{/Control}');
		await press('Link');
		await page.getByLabelText('Address').fill('javascript:alert(1)');
		await userEvent.keyboard('{Enter}');
		expect(kept()).toBe('Tea');
		await page.getByLabelText('Address').fill('example.com');
		await userEvent.keyboard('{Enter}');
		expect(kept()).toBe('[Tea](https://example.com)');
	});

	it('follows a value that changes from outside', async () => {
		await render(RichTextHarness, { start: 'Tea' });
		await expect.element(box()).toBeVisible();
		await press('Replace');
		await expect.element(box()).toHaveTextContent('From outside');
	});
});

describe('Markdown', () => {
	it.each([
		'### A\n\nOne\ntwo\n\n- a\n- **b** c\n\n1. x\n2. y\n\n> said',
		'[a](https://a.example/b_c) and *soft*'
	])('reads and writes %j the same', (text) => {
		expect(writeMarkdown(readMarkdown(text))).toBe(text);
	});

	it('reads a mark that touches a letter', () => {
		expect(readMarkdown('**Note:**text').textContent).toBe('Note:text');
	});

	it('keeps what it does not know as words', () => {
		expect(readMarkdown('<b>x</b> `y` | z').textContent).toBe('<b>x</b> `y` | z');
	});

	it('takes only addresses a link may carry', () => {
		expect(safeAddress('javascript:x')).toBeUndefined();
		expect(safeAddress('//evil.example')).toBeUndefined();
		expect(safeAddress('/products/tea')).toBe('/products/tea');
	});
});
