import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import Tree from './Tree.svelte';
import TreeHarness from './TreeHarness.svelte';

const row = (id: string) => document.querySelector<HTMLElement>(`[data-tree-row="${id}"]`)!;
const order = () =>
	[...document.querySelectorAll<HTMLElement>('[data-tree-row]')].map(
		(one) => `${one.dataset.treeRow}${one.getAttribute('aria-level')}`
	);
const send = (target: EventTarget, type: string, x: number, y: number) =>
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y })
	);

/** Takes a row and holds it over another one; `share` is how far down that row, 0 to 1. */
function hold(id: string, over: string, share: number) {
	const from = row(id).getBoundingClientRect();
	send(row(id), 'pointerdown', from.left + 60, from.top + 4);
	const to = row(over).getBoundingClientRect();
	send(window, 'pointermove', to.left + 60, to.top + to.height * share);
}

describe('Tree', () => {
	it('opens and closes a branch, and opens an item', async () => {
		const onopen = vi.fn();
		await render(TreeHarness, { onopen });
		expect(order()).toEqual(['drinks1', 'tea2', 'coffee2', 'food1', 'note1']);
		await page.getByText('Note').click();
		expect(onopen).toHaveBeenCalledWith('note');
		await page.getByText('Drinks').click();
		await expect.poll(order).toEqual(['drinks1', 'food1', 'note1']);
	});

	it('opens the branch of the active item, which can still be closed', async () => {
		await render(TreeHarness, { active: 'tea' });
		await expect.poll(order).toEqual(['drinks1', 'tea2', 'coffee2', 'food1', 'note1']);
		await page.getByText('Drinks').click();
		await expect.poll(order).toEqual(['drinks1', 'food1', 'note1']);
	});

	it('drops an item into a branch and opens it', async () => {
		const onmove = vi.fn();
		await render(TreeHarness, { onmove });
		hold('note', 'food', 0.5);
		await expect.poll(() => row('food').dataset.drop).toBe('into');
		send(window, 'pointerup', 0, 0);
		await expect.poll(order).toEqual(['drinks1', 'tea2', 'coffee2', 'food1', 'note2']);
		expect(onmove).toHaveBeenCalledExactlyOnceWith({ id: 'note', parent: 'food', index: 0 });
	});

	it('drops an item between two others', async () => {
		await render(TreeHarness);
		hold('note', 'coffee', 0.1);
		await expect.poll(() => row('coffee').dataset.drop).toBe('before');
		send(window, 'pointerup', 0, 0);
		await expect.poll(order).toEqual(['drinks1', 'tea2', 'note2', 'coffee2', 'food1']);
	});

	it('refuses a branch inside itself, and Escape gives a drag up', async () => {
		const onmove = vi.fn();
		await render(TreeHarness, { onmove });
		hold('drinks', 'tea', 0.1);
		await expect.poll(() => document.querySelector('.miral-drag-ghost')).not.toBeNull();
		expect(document.querySelector('[data-drop]')).toBeNull();
		send(window, 'pointerup', 0, 0);
		hold('note', 'food', 0.5);
		await userEvent.keyboard('{Escape}');
		send(window, 'pointerup', 0, 0);
		await expect.poll(() => document.querySelector('.miral-drag-ghost')).toBeNull();
		expect(onmove).not.toHaveBeenCalled();
	});

	it('moves with Alt and the arrow keys and keeps the keyboard on the item', async () => {
		await render(TreeHarness);
		row('note').focus();
		await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
		await expect.poll(order).toEqual(['drinks1', 'tea2', 'coffee2', 'food1', 'note2']);
		await expect.poll(() => document.activeElement === row('note')).toBe(true);
		await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{ArrowUp}{/Alt}');
		await expect.poll(order).toEqual(['drinks1', 'tea2', 'coffee2', 'note1', 'food1']);
	});

	it('turns in and out around where the page reads from right to left', async () => {
		document.documentElement.dir = 'rtl';
		try {
			await render(TreeHarness);
			row('note').focus();
			await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}');
			await expect.poll(order).toEqual(['drinks1', 'tea2', 'coffee2', 'food1', 'note2']);
		} finally {
			document.documentElement.dir = '';
		}
	});

	it('renames with F2, and Escape keeps the old name', async () => {
		const onrename = vi.fn();
		await render(TreeHarness, { onrename });
		row('tea').focus();
		await userEvent.keyboard('{F2}');
		await expect.element(page.getByRole('textbox')).toHaveValue('Tea');
		await userEvent.keyboard('Green tea{Enter}');
		await vi.waitFor(() => expect(onrename).toHaveBeenCalledExactlyOnceWith('tea', 'Green tea'));
		await userEvent.keyboard('{F2}');
		await expect.element(page.getByRole('textbox')).toBeVisible();
		await userEvent.keyboard('Other{Escape}');
		await expect.poll(() => document.querySelector('input')).toBeNull();
		expect(onrename).toHaveBeenCalledTimes(1);
	});

	it('shows the actions on the row that is pointed at, and in its menu', async () => {
		const ondelete = vi.fn();
		const onopen = vi.fn();
		await render(TreeHarness, { ondelete, onopen });
		await userEvent.hover(row('tea'));
		await page.getByRole('button', { name: 'Delete' }).click();
		expect(ondelete).toHaveBeenCalledWith('tea');
		expect(onopen).not.toHaveBeenCalled();
		await page.getByText('Note').click({ button: 'right' });
		await page.getByRole('menuitem', { name: 'Delete' }).click();
		await vi.waitFor(() => expect(ondelete).toHaveBeenLastCalledWith('note'));
	});

	it('says more about a row on hover, and lets one stand out', async () => {
		await render(Tree, {
			label: 'Mail',
			items: [
				{ id: 'a', label: 'New', strong: true, title: 'From Ada' },
				{ id: 'b', label: 'Read' }
			]
		});
		expect(row('a').title).toBe('From Ada');
		const weight = (name: string) =>
			Number(getComputedStyle(page.getByText(name).element()).fontWeight);
		expect(weight('New')).toBeGreaterThan(weight('Read'));
	});
});
