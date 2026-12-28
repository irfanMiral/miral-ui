import { expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { TabManager } from '../kernel/tab-manager.svelte';
import TabStrip from './TabStrip.svelte';
import type { TabLabels } from './types';

const labels = new Proxy({} as TabLabels, { get: (_, name) => String(name) });
const strip = async () => {
	const manager = new TabManager('strip-test');
	manager.open('/a', { title: 'Orders' });
	manager.open('/b', { title: 'Products' });
	await render(TabStrip, { manager, labels, go: vi.fn(), onnew: vi.fn() });
	return manager;
};

it('says which tab has unsaved work, also when it is pinned', async () => {
	const manager = await strip();
	const [orders] = manager.tabs;
	await expect.element(page.getByRole('tab', { name: 'Orders', exact: true })).toBeVisible();
	manager.dirty.add(orders.id);
	await expect.element(page.getByRole('tab', { name: 'Orders, unsaved' })).toBeVisible();
	manager.pin(orders.id, true);
	await expect.element(page.getByRole('tab', { name: 'Orders, unsaved' })).toBeVisible();
});

it('closes the tab in focus with Delete, and asks when its work is not saved', async () => {
	const manager = await strip();
	manager.guard = vi.fn(() => false);
	manager.dirty.add(manager.tabs[1].id);
	const products = page.getByRole('tab', { name: 'Products, unsaved' });
	await expect.element(products).toBeVisible();
	products.element().focus();
	await userEvent.keyboard('{Delete}');
	await expect.poll(() => manager.guard).toHaveBeenCalledWith(['Products']);
	expect(manager.tabs).toHaveLength(2);
	manager.dirty.clear();
	await userEvent.keyboard('{Delete}');
	await expect.poll(() => manager.tabs.length).toBe(1);
});

it('holds nothing but tabs for a screen reader', async () => {
	await strip();
	const list = page.getByRole('tablist').element();
	for (const child of list.children) expect(child.getAttribute('role')).toBe('none');
	for (const button of list.querySelectorAll('button:not([role=tab])'))
		expect(button.getAttribute('aria-hidden')).toBe('true');
});

it('asks before a page beside a list goes away with unsaved work', async () => {
	const manager = new TabManager('leave-test');
	expect(await manager.mayLeave('peek:/a', 'A')).toBe(true);
	manager.dirty.add('peek:/a');
	manager.guard = vi.fn(() => false);
	expect(await manager.mayLeave('peek:/a', 'A')).toBe(false);
	expect(manager.guard).toHaveBeenCalledWith(['A']);
});

it('keeps a page that was only looked at once it is changed or its tab is pressed twice', async () => {
	const manager = await strip();
	const last = () => manager.tabs[manager.tabs.length - 1];
	manager.open('/c', { title: 'Customers', preview: true });
	const customers = page.getByRole('tab', { name: 'Customers, preview' });
	await expect.element(customers).toBeVisible();
	await userEvent.dblClick(customers);
	expect(last().preview).toBeUndefined();
	manager.open('/d', { title: 'Invoices', preview: true });
	manager.open('/e', { title: 'Reports', preview: true });
	expect(manager.tabs.map((tab) => tab.title)).not.toContain('Invoices');
	manager.dirty.add(last().id);
	manager.dirty.delete(last().id);
	manager.open('/f', { title: 'Files', preview: true });
	expect(manager.tabs.map((tab) => tab.title)).toContain('Reports');
});
