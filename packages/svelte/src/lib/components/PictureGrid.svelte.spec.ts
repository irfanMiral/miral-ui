import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import type { Picture } from './PictureGrid.svelte';
import PictureGridHarness from './PictureGridHarness.svelte';

const sample: Picture[] = [
	{ id: 'a', alt: 'Alpha', text: 'Alpha', badge: 'First' },
	{ id: 'b', alt: 'Beta', text: 'Beta' },
	{ id: 'c', alt: 'Gamma', text: 'Gamma' },
	{ id: 'd', alt: 'Delta', text: 'Delta' },
	{ id: 'e', alt: 'Epsilon', text: 'Epsilon' }
];

const tiles = () => [...document.querySelectorAll<HTMLElement>('.miral-picture')];
const order = () => tiles().map((el) => el.dataset.picture);
const tileOf = (id: string) =>
	document.querySelector<HTMLElement>(`.miral-picture[data-picture="${id}"]`)!;
const surfaceOf = (id: string) => tileOf(id).querySelector<HTMLElement>('[data-picture-surface]')!;

const send = (target: EventTarget, type: string, x: number, y: number) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y })
	);

function drag(from: HTMLElement, to: HTMLElement, share: number) {
	const a = from.getBoundingClientRect();
	const b = to.getBoundingClientRect();
	send(from, 'pointerdown', a.left + a.width / 2, a.top + a.height / 2);
	send(window, 'pointermove', b.left + b.width * share, b.top + b.height / 2);
	send(window, 'pointerup', b.left + b.width * share, b.top + b.height / 2);
}

function rectsOverlap(a: DOMRect, b: DOMRect) {
	return (
		a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
	);
}

afterEach(() => page.viewport(1100, 800));

describe('PictureGrid drag-to-reorder', () => {
	it('reorders by pointer drag, emits the new order, and preserves keyed DOM nodes', async () => {
		await page.viewport(1100, 800);
		const onreorder = vi.fn();
		await render(PictureGridHarness, { initial: sample, reorderable: true, onreorder });

		const nodeA = tileOf('a');
		const nodeC = tileOf('c');
		drag(surfaceOf('a'), tileOf('c'), 0.8);

		await expect.poll(order).toEqual(['b', 'c', 'a', 'd', 'e']);
		expect(onreorder).toHaveBeenCalledExactlyOnceWith(['b', 'c', 'a', 'd', 'e']);
		expect(tileOf('a')).toBe(nodeA);
		expect(tileOf('c')).toBe(nodeC);
	});

	it('cancels an active drag on Escape without emitting onreorder', async () => {
		await page.viewport(1100, 800);
		const onreorder = vi.fn();
		await render(PictureGridHarness, { initial: sample, reorderable: true, onreorder });

		const from = surfaceOf('a');
		const to = tileOf('c');
		const a = from.getBoundingClientRect();
		const b = to.getBoundingClientRect();
		send(from, 'pointerdown', a.left + a.width / 2, a.top + a.height / 2);
		send(window, 'pointermove', b.left + b.width * 0.8, b.top + b.height / 2);
		await expect.poll(() => document.querySelector('.miral-drag-ghost')).not.toBeNull();

		await userEvent.keyboard('{Escape}');
		send(window, 'pointerup', 0, 0);

		await expect.poll(() => document.querySelector('.miral-drag-ghost')).toBeNull();
		expect(onreorder).not.toHaveBeenCalled();
		expect(order()).toEqual(['a', 'b', 'c', 'd', 'e']);
	});

	it('supports keyboard reordering with Alt+arrows, Home and End while keeping focus on the moved tile', async () => {
		await page.viewport(1100, 800);
		const onreorder = vi.fn();
		await render(PictureGridHarness, { initial: sample, reorderable: true, onreorder });

		surfaceOf('b').focus();
		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
		await expect.poll(order).toEqual(['b', 'a', 'c', 'd', 'e']);
		expect(document.activeElement).toBe(surfaceOf('b'));

		await userEvent.keyboard('{Alt>}{End}{/Alt}');
		await expect.poll(order).toEqual(['a', 'c', 'd', 'e', 'b']);
		expect(document.activeElement).toBe(surfaceOf('b'));

		await userEvent.keyboard('{Alt>}{Home}{/Alt}');
		await expect.poll(order).toEqual(['b', 'a', 'c', 'd', 'e']);
		expect(document.activeElement).toBe(surfaceOf('b'));
	});

	it('preserves onpick clicks without triggering onpick after a drag', async () => {
		await page.viewport(1100, 800);
		const onpick = vi.fn();
		const onreorder = vi.fn();
		await render(PictureGridHarness, {
			initial: sample,
			reorderable: true,
			onpick,
			onreorder
		});

		await page.getByRole('button', { name: 'Beta' }).click();
		expect(onpick).toHaveBeenCalledExactlyOnceWith('b');

		onpick.mockClear();
		drag(surfaceOf('a'), tileOf('c'), 0.8);
		await expect.poll(order).toEqual(['b', 'c', 'a', 'd', 'e']);
		expect(onreorder).toHaveBeenCalledTimes(1);
		expect(onpick).not.toHaveBeenCalled();
	});

	it('handles empty and single-item lists cleanly without enabling reorder', async () => {
		const onreorder = vi.fn();
		const empty = await render(PictureGridHarness, {
			initial: [],
			reorderable: true,
			lead: true,
			onreorder
		});
		expect(tiles()).toHaveLength(0);
		expect(document.querySelector('.miral-pictures')?.hasAttribute('data-reorderable')).toBe(false);
		await empty.unmount();

		await render(PictureGridHarness, {
			initial: [sample[0]],
			reorderable: true,
			lead: true,
			onreorder
		});
		expect(tiles()).toHaveLength(1);
		expect(document.querySelector('.miral-pictures')?.hasAttribute('data-reorderable')).toBe(false);
	});
});

describe('PictureGrid lead first tile', () => {
	for (const width of [390, 1100, 1440]) {
		it(`gives the first tile larger space without overlap or overflow at ${width}px`, async () => {
			await page.viewport(width, 900);
			await render(PictureGridHarness, {
				initial: sample,
				lead: true,
				withActions: true,
				reorderable: true
			});

			const list = document.querySelector<HTMLElement>('.miral-pictures')!;
			expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth + 1);

			const boxes = tiles().map((el) => el.getBoundingClientRect());
			expect(boxes[0].width).toBeGreaterThan(boxes[1].width * 1.5);
			if (width >= 1100) {
				expect(boxes[0].height).toBeGreaterThan(boxes[1].height * 1.5);
			}

			for (let i = 0; i < boxes.length; i++) {
				for (let j = i + 1; j < boxes.length; j++) {
					expect(rectsOverlap(boxes[i], boxes[j])).toBe(false);
				}
			}
		});
	}
});
