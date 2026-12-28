import { expect, it } from 'vitest';
import { layoutItems } from './layout-items';
import type { LayoutPrefs } from './layout-prefs.svelte';
import type { ShellLabels } from './types';

const labels = new Proxy({}, { get: (_, key) => String(key) }) as ShellLabels;
const prefs: LayoutPrefs = {
	menu: true,
	rail: false,
	status: true,
	zen: false,
	centered: true,
	sidebarRight: true,
	panelAlign: 'center'
};

it('shows parts with an eye, choices with a tick, and shortcuts in quiet ink', () => {
	const items = layoutItems({
		prefs,
		labels,
		panelOpen: true,
		sidebarOpen: true,
		chord: (command) => (command === 'view.sidebar' ? 'Ctrl+B' : undefined),
		density: {
			id: 'density',
			label: 'Density',
			value: 'compact',
			choices: [
				{ value: 'compact', label: 'Compact' },
				{ value: 'touch', label: 'Touch' }
			],
			choose: () => {}
		}
	});
	const one = (value: string) => items.find((item) => item.value === `layout:${value}`);
	expect(one('menu')?.mark).toBe('eye');
	expect(one('rail')?.mark).toBe('eye-off');
	expect(one('sidebar')?.hint).toBe('Ctrl+B');
	expect(one('side:right')?.mark).toBe('check');
	expect(one('side:left')?.mark).toBeUndefined();
	expect(one('align:center')?.mark).toBe('check');
	expect(one('density:touch')?.mark).toBeUndefined();
	expect(items.every((item) => item.icon)).toBe(true);
});
