import { page } from 'vitest/browser';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RecordLoadingHarness from './RecordLoadingHarness.svelte';

it('names the record by its tab while it loads', async () => {
	await render(RecordLoadingHarness);
	await expect.element(page.getByRole('heading', { name: 'ORD-1' })).toBeInTheDocument();
});
