import { render } from 'vitest-browser-svelte';
import { expect, it } from 'vitest';
import DefList from './DefList.svelte';

it.each(['facts', 'rows', 'sums'] as const)(
	'shows two lines with the same label (%s)',
	async (layout) => {
		const { container } = await render(DefList, {
			layout,
			items: [
				{ label: 'Gift card', value: '10' },
				{ label: 'Gift card', value: '20' }
			]
		});
		expect([...container.querySelectorAll('dd')].map((one) => one.textContent?.trim())).toEqual([
			'10',
			'20'
		]);
	}
);
