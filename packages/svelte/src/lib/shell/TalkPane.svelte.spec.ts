import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import TalkPaneProbe from './TalkPaneProbe.svelte';

describe('the pane of a conversation in the right panel', () => {
	it('shows the title, the talk and the answer box, and the history only when asked for', async () => {
		await render(TalkPaneProbe);
		await expect.element(page.getByText('Late order')).toBeVisible();
		await expect.element(page.getByText('Where is it?')).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: 'Answer' })).toBeVisible();
		expect(page.getByText('Older talks').query()).toBeNull();
		await page.getByRole('button', { name: 'History' }).click();
		await expect.element(page.getByText('Older talks')).toBeVisible();
	});
});
