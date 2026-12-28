import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConversationHarness from './ConversationHarness.svelte';

beforeEach(() => page.viewport(1200, 800));
afterEach(() => page.viewport(414, 896));

const box = () => page.getByRole('textbox', { name: 'Your answer' });

describe('a conversation', () => {
	it('lists what was said and links its facts', async () => {
		await render(ConversationHarness, { onsend: vi.fn(), onnote: vi.fn() });
		await expect.element(page.getByRole('list', { name: 'Conversation' })).toBeVisible();
		await expect.element(page.getByText('Where is it?')).toBeVisible();
		await expect.element(page.getByText('On its way.')).toBeVisible();
		await expect.element(page.getByText('closed it')).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: '1042' }))
			.toHaveAttribute('href', '#order');
	});

	it('sends with the keyboard and empties the box', async () => {
		const onsend = vi.fn(async () => {});
		await render(ConversationHarness, { onsend, onnote: vi.fn() });
		await expect.element(page.getByRole('button', { name: 'Send' })).toBeDisabled();
		await box().fill('  Tomorrow. ');
		await userEvent.keyboard('{Control>}{Enter}{/Control}');
		await expect.element(box()).toHaveValue('');
		expect(onsend).toHaveBeenCalledExactlyOnceWith('Tomorrow.');
	});

	it('keeps the text when it could not be sent', async () => {
		const onsend = vi.fn(async () => {
			throw new Error('offline');
		});
		await render(ConversationHarness, { onsend, onnote: vi.fn() });
		await box().fill('Tomorrow.');
		await page.getByRole('button', { name: 'Send' }).click();
		await expect.element(page.getByRole('alert')).toHaveTextContent('Not sent.');
		await expect.element(box()).toHaveValue('Tomorrow.');
	});

	it('sends a note to our own people only', async () => {
		const [onsend, onnote] = [vi.fn(), vi.fn(async () => {})];
		await render(ConversationHarness, { onsend, onnote });
		await expect.element(page.getByText('Team only')).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: 'Taken by' })).toBeVisible();
		await box().fill('Paid twice?');
		await page.getByRole('button', { name: 'Note' }).click();
		await expect.element(box()).toHaveValue('');
		expect(onnote).toHaveBeenCalledExactlyOnceWith('Paid twice?');
		expect(onsend).not.toHaveBeenCalled();
	});
});
