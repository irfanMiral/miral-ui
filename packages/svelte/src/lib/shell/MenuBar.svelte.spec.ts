import { page, userEvent } from 'vitest/browser';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { Workbench } from '../kernel/workbench.svelte';
import MenuBar from './MenuBar.svelte';

it('opens the next menu as soon as the pointer is on it', async () => {
	const workbench = new Workbench('menubar-test', () => {});
	for (const id of ['go', 'view']) {
		workbench.commands.register({ id: `${id}.one`, title: `${id} one`, run: () => {} });
		workbench.menus.define({ id, label: id });
		workbench.menus.place(id, `${id}.one`);
	}
	await render(MenuBar, { workbench, label: 'Menus' });
	await page.getByRole('menuitem', { name: 'go' }).click();
	const next = page.getByRole('menuitem', { name: 'view' });
	const entered = new Promise<number>((resolve) =>
		next
			.element()
			.addEventListener('pointerenter', () => resolve(performance.now()), { once: true })
	);
	const opened = new Promise<number>((resolve) =>
		new MutationObserver(() => {
			if (next.element().getAttribute('aria-expanded') === 'true') resolve(performance.now());
		}).observe(next.element(), { attributes: true })
	);
	await userEvent.hover(next);
	expect((await opened) - (await entered)).toBeLessThan(80);
});

it('folds the menus into one button when there is no room', async () => {
	const workbench = new Workbench('menubar-fold', () => {});
	for (const id of ['go', 'view']) {
		workbench.commands.register({ id: `${id}.one`, title: `${id} one`, run: () => {} });
		workbench.menus.define({ id, label: `Long menu ${id}` });
		workbench.menus.place(id, `${id}.one`);
	}
	await render(MenuBar, { workbench, label: 'Menus' });
	const holder = page.getByRole('menubar').element().parentElement!.parentElement!.parentElement!;
	holder.style.cssText = 'display:flex;width:400px';
	await expect.element(page.getByRole('menuitem', { name: 'Long menu go' })).toBeVisible();
	holder.style.width = '90px';
	await expect.element(page.getByRole('button', { name: 'Menus' })).toBeVisible();
	await page.getByRole('button', { name: 'Menus' }).click();
	await page.getByRole('menuitem', { name: 'Long menu view' }).click();
	await expect.element(page.getByRole('menuitem', { name: 'view one' })).toBeVisible();
});
