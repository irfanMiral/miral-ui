import { describe, expect, it } from 'vitest';
import { groupOf, menuNodes } from './menu-entries';

describe('menu entries', () => {
	it('gathers the entries of one submenu where the first of them stands', () => {
		const nodes = menuNodes([
			{ id: 'a', label: 'A' },
			{ id: 'b', label: 'B', submenu: 'Theme' },
			{ id: 'c', label: 'C' },
			{ id: 'd', label: 'D', submenu: 'Theme', checked: true }
		]);
		expect(nodes).toHaveLength(3);
		expect(nodes[1]).toMatchObject({ submenu: 'Theme', specs: [{ id: 'b' }, { id: 'd' }] });
	});

	it('names the group of a node by its first entry', () => {
		const [one, sub] = menuNodes([
			{ id: 'a', label: 'A', group: 'x' },
			{ id: 'b', label: 'B', group: 'y', submenu: 'S' }
		]);
		expect([groupOf(one), groupOf(sub)]).toEqual(['x', 'y']);
	});
});
