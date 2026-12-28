import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import BarList from './BarList.svelte';
import Chart from './Chart.svelte';
import StatGrid from './StatGrid.svelte';

describe('Chart', () => {
	const props = {
		label: 'Sales',
		points: ['Mon', 'Tue', 'Wed'],
		format: (value: number) => `€${value}`,
		series: [
			{ id: 'web', label: 'Web', values: [10, 20, 30] },
			{ id: 'till', label: 'Till', values: [5, 15, 25] }
		]
	};

	it('reads every series of a point out, and walks the points with the arrow keys', async () => {
		await render(Chart, props);
		const reader = page.getByRole('slider', { name: 'Sales' });
		await expect.element(reader).toHaveAttribute('aria-valuetext', 'Wed: Web €30, Till €25');
		(reader.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(reader).toHaveAttribute('aria-valuetext', 'Tue: Web €20, Till €15');
	});

	it('leaves out what has not happened yet', async () => {
		const series = [{ ...props.series[0], values: [10] }, props.series[1]];
		await render(Chart, { ...props, series });
		await expect
			.element(page.getByRole('slider'))
			.toHaveAttribute('aria-valuetext', 'Wed: Till €25');
	});

	it('names the series only when there is more than one', async () => {
		const { rerender } = await render(Chart, props);
		await expect.element(page.getByText('Till')).toBeInTheDocument();
		await rerender({ ...props, series: [props.series[0]] });
		await expect.element(page.getByText('Web')).not.toBeInTheDocument();
	});

	it('draws nothing to read when there are no points', async () => {
		await render(Chart, { ...props, points: [], series: [] });
		await expect.element(page.getByRole('slider')).not.toBeInTheDocument();
	});
});

describe('BarList', () => {
	it('says so when it is empty', async () => {
		await render(BarList, { label: 'Best', items: [], empty: 'No sales yet' });
		await expect.element(page.getByText('No sales yet')).toBeInTheDocument();
	});
});

describe('StatGrid', () => {
	it('links a figure to where it comes from', async () => {
		await render(StatGrid, { items: [{ label: 'Low stock', value: '4', href: '/stock' }] });
		await expect.element(page.getByRole('link', { name: '4' })).toHaveAttribute('href', '/stock');
	});

	it('lets the last row fill up, on two columns and on more', async () => {
		const items = ['A', 'B', 'C', 'D', 'E'].map((label) => ({ label, value: '1' }));
		for (const width of [390, 1200]) {
			await page.viewport(width, 800);
			const { container, unmount } = await render(StatGrid, { items });
			const grid = container.querySelector('dl')!.getBoundingClientRect();
			const tiles = [...container.querySelectorAll('dl > div')].map((tile) =>
				tile.getBoundingClientRect()
			);
			const bottom = Math.max(...tiles.map((tile) => tile.top));
			const last = tiles.filter((tile) => tile.top === bottom);
			const edge = Math.max(...last.map((tile) => tile.right));
			expect(Math.abs(edge - grid.right), `at ${width}`).toBeLessThan(1);
			await unmount();
		}
	});
});
