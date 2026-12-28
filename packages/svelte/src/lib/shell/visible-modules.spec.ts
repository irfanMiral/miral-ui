import { TableIcon } from '@lucide/svelte';
import { describe, expect, it } from 'vitest';
import type { ShellModule } from './types';
import { visibleModules } from './visible-modules';

const item = (id: string, part?: string) => ({
	id,
	href: `/${id}`,
	label: id,
	icon: TableIcon,
	part
});
const modules: ShellModule[] = [
	{ id: 'kitchen', label: 'Kitchen', icon: TableIcon, items: [item('recipes', 'catalog.recipe')] },
	{
		id: 'sales',
		label: 'Sales',
		icon: TableIcon,
		items: [
			{
				...item('orders'),
				children: [
					{ id: 'tables', href: '/orders?t=1', label: 'Tables', part: 'pos.tables' },
					{ id: 'all', href: '/orders', label: 'All' }
				]
			},
			item('shifts', 'pos.shift')
		]
	}
];

describe('the areas a person sees', () => {
	it('are all of them when nothing has a key that is refused', () => {
		expect(visibleModules(modules, () => true)).toEqual(modules);
	});

	it('leave out refused entries and views, and an area with nothing left', () => {
		const shown = visibleModules(modules, (part) => !part || part === 'pos.shift');
		expect(shown.map((module) => module.id)).toEqual(['sales']);
		expect(shown[0].items.map((entry) => entry.id)).toEqual(['orders', 'shifts']);
		expect(shown[0].items[0].children?.map((child) => child.id)).toEqual(['all']);
	});
});
