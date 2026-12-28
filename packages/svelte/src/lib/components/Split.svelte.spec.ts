import { page } from 'vitest/browser';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SplitHarness from './SplitHarness.svelte';
import '../styles/styles.css';

const top = (part: string) =>
	document.querySelector(`[data-part=${part}]`)!.getBoundingClientRect().top;

it('puts the aside beside the main part from 64rem of room, and under it below', async () => {
	await page.viewport(1400, 900);
	const view = await render(SplitHarness, { width: '1024px' });
	expect(top('side')).toBe(top('main'));
	await view.rerender({ width: '1000px' });
	expect(top('side')).toBeGreaterThan(top('main'));
});
