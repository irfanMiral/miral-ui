import { flushSync } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { TableIcon } from '@lucide/svelte';
import { Workbench } from '../kernel/workbench.svelte';
import { createPages, type Pages } from './pages.svelte';

const module = (id: string, href: string) => ({
	id,
	label: id,
	icon: TableIcon,
	items: [{ id, label: id, href, icon: TableIcon }]
});
const modules = [
	module('home', '/'),
	module('sales', '/orders'),
	module('stock', '/stock'),
	{
		...module('settings', '/company'),
		items: [
			{
				id: 'business',
				label: 'Business',
				href: '/orders',
				icon: TableIcon,
				children: [{ id: 'unpaid', label: 'Unpaid', href: '/orders?status=unpaid' }]
			}
		]
	}
];

let stop = () => {};
afterEach(() => stop());

/** An app whose router does what the kernel asks at once. */
function app(section?: string) {
	let path = $state('/');
	let kept = '';
	let opened = 0;
	let pages!: Pages;
	const workbench = new Workbench('pages-test', (url) => (path = url));
	stop = $effect.root(() => {
		pages = createPages({
			workbench,
			modules: () => modules,
			path: () => path,
			goTo: () => 'Go',
			section,
			keepSection: (id) => (kept = id),
			onopened: () => opened++
		});
	});
	flushSync();
	return { workbench, pages, kept: () => kept, opened: () => opened };
}

describe('the menu section', () => {
	it('stays where people worked when the last tab is closed', async () => {
		const { workbench, pages, kept } = app();
		pages.open('/orders');
		flushSync();
		expect(pages.current?.id).toBe('sales');
		expect(kept()).toBe('');
		await workbench.close(workbench.tabs.active!.id);
		flushSync();
		expect(pages.current?.id).toBe('sales');
		expect(pages.isActive('/orders')).toBe(false);
		expect(kept()).toBe('sales');
	});

	it('stays on one picked in the rail, and follows the page again once one opens', async () => {
		const { workbench, pages } = app();
		pages.open('/orders');
		flushSync();
		pages.pick('stock');
		await workbench.close(workbench.tabs.active!.id);
		flushSync();
		expect(pages.current?.id).toBe('stock');
		pages.open('/');
		flushSync();
		expect(pages.current?.id).toBe('home');
	});

	it('comes back after a refresh with nothing open', () => {
		expect(app('stock').pages.current?.id).toBe('stock');
	});
});

describe('saved views and folders under a page', () => {
	it('is active on the page and on the pages under it', () => {
		const { pages } = app();
		pages.open('/orders');
		flushSync();
		expect(pages.isActive('/orders')).toBe(true);
		pages.open('/orders/7');
		flushSync();
		expect(pages.isActive('/orders')).toBe(true);
	});

	it('filters the open tab of the list and opens no other', () => {
		const { workbench, pages } = app();
		pages.open('/orders');
		workbench.tabs.keep(workbench.tabs.active!.id);
		pages.open('/stock');
		pages.open('/orders?status=unpaid');
		flushSync();
		expect(workbench.tabs.active?.url.split('?')[0]).toBe('/orders');
		expect(workbench.tabs.tabs).toHaveLength(2);
	});

	it('goes from page to page in one tab, and leaves a page that is left by its own link', () => {
		const { workbench, pages } = app();
		const paths = () => workbench.tabs.tabs.map((tab) => tab.url);
		pages.open('/orders');
		pages.open('/stock');
		expect(paths()).toEqual(['/stock']);
		pages.follow('/orders/7');
		expect(paths()).toEqual(['/stock', '/orders/7']);
		pages.open('/orders');
		expect(paths()).toEqual(['/stock', '/orders']);
	});

	it('is found by the name of each view', () => {
		const { pages } = app();
		const found = pages.all.filter((page) => page.entry === 'Business');
		expect(found.map((page) => page.label)).toEqual(['Unpaid']);
	});
});

describe('one page is one tab', () => {
	const count = (workbench: Workbench, path: string) =>
		workbench.tabs.tabs.filter((tab) => tab.url.split('?')[0] === path).length;

	it('holds for the start panel and a link in a page (pages.open)', () => {
		const { workbench, pages } = app();
		pages.open('/orders');
		pages.open('/stock');
		pages.open('/orders');
		expect(count(workbench, '/orders')).toBe(1);
		expect(workbench.tabs.active?.url).toBe('/orders');
	});

	it('holds for the Go menu', async () => {
		const { workbench, pages } = app();
		pages.open('/orders');
		await workbench.commands.execute('go.stock');
		await workbench.commands.execute('go.sales');
		expect(count(workbench, '/orders')).toBe(1);
		expect(count(workbench, '/stock')).toBe(1);
	});

	it('holds for a page opened straight on the workbench (Run menu, account, help)', () => {
		const { workbench } = app();
		workbench.open('/orders?status=unpaid');
		workbench.open('/stock');
		workbench.open('/orders');
		expect(count(workbench, '/orders')).toBe(1);
		expect(workbench.tabs.active?.url.split('?')[0]).toBe('/orders');
	});

	it('holds for two quick presses before the router answers', () => {
		let go = (_url: string) => {};
		const workbench = new Workbench('quick-test', (url) => go(url));
		go = () => {};
		workbench.open('/orders');
		workbench.open('/orders');
		workbench.open('/stock');
		workbench.open('/stock');
		expect(workbench.tabs.tabs.map((tab) => tab.url)).toEqual(['/orders', '/stock']);
	});

	it('holds for a background open of a page that is open', () => {
		const { workbench, pages } = app();
		pages.open('/orders');
		pages.openInBackground('/orders?page=2');
		expect(count(workbench, '/orders')).toBe(1);
	});
});

describe('opening a page', () => {
	it('tells the shell after a page opens, so a phone closes its drawer', () => {
		const { pages, opened } = app();
		pages.open('/orders');
		expect(opened()).toBe(1);
		pages.follow('/stock');
		expect(opened()).toBe(2);
	});
});
