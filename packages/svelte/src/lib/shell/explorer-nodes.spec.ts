import { TableIcon } from '@lucide/svelte';
import { describe, expect, it } from 'vitest';
import { areaNodes, findEntries, headingId, openIds, loaders } from './explorer-nodes';
import type { ShellModule } from './types';

const module: ShellModule = {
	id: 'sales',
	label: 'Sales',
	icon: TableIcon,
	items: [
		{
			id: 'orders',
			href: '/orders',
			label: 'Orders',
			icon: TableIcon,
			words: ['siparis'],
			children: [{ id: 'unpaid', href: '/orders?status=unpaid', label: 'Unpaid', count: 3 }]
		},
		{ id: 'tax', href: '/tax', label: 'Tax rules', icon: TableIcon, section: 'Setup' },
		{
			id: 'products',
			href: '/products',
			label: 'Products',
			icon: TableIcon,
			load: async () => [{ id: 'cat-1', href: '/products?category=1', label: 'Games' }]
		}
	]
};

describe('the tree of an area', () => {
	it('puts daily pages first and sections under a heading that starts closed', () => {
		const nodes = areaNodes(module);
		expect(nodes.map((node) => node.id)).toEqual([
			'orders',
			'products',
			headingId('sales', 'Setup')
		]);
		expect(nodes[0].children?.[0]).toMatchObject({ label: 'Unpaid', badge: 3 });
		expect(openIds(nodes, new Map())).not.toContain(headingId('sales', 'Setup'));
		expect(openIds(nodes, new Map([[headingId('sales', 'Setup'), true]]))).toContain(
			headingId('sales', 'Setup')
		);
	});

	it('shows a folder that is not asked yet as an empty one, and its children once known', () => {
		expect(areaNodes(module).find((node) => node.id === 'products')?.children).toEqual([]);
		const known = new Map([['products', [{ id: 'c', href: '/p', label: 'Games' }]]]);
		expect(areaNodes(module, known).find((node) => node.id === 'products')?.children).toHaveLength(
			1
		);
		expect([...loaders(module).keys()]).toEqual(['products']);
	});
});

describe('the filter over all areas', () => {
	it('finds by label, by other words and without accents', () => {
		const labels = (text: string) =>
			findEntries([module], text).flatMap((group) => group.children?.map((one) => one.label) ?? []);
		expect(labels('unpa')).toEqual(['Unpaid']);
		expect(labels('SIPARİŞ')).toEqual(['Orders']);
		expect(labels('zzz')).toEqual([]);
	});
});

describe('live badges', () => {
	it('reads a function badge where the node is made', () => {
		const module = {
			id: 'm',
			label: 'M',
			icon: (() => null) as never,
			items: [{ id: 'a', href: '/a', label: 'A', icon: (() => null) as never, badge: () => 4 }]
		};
		expect(areaNodes(module)[0].badge).toBe(4);
	});
});
