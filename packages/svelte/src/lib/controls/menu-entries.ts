import type { Component } from 'svelte';

/** One entry of any menu: the bar, "...", right click, the account menu. */
export interface MenuSpec {
	id: string;
	label: string;
	icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
	/** Already written for people, like "Ctrl+S". */
	shortcut?: string;
	disabled?: boolean;
	/** Draws a tick in the column of its own; set on an entry that is on or off, or one of a choice. */
	checked?: boolean;
	/** A hairline goes between two groups. */
	group?: string;
	/** Entries with the same name stand in one submenu, where the first of them stands. */
	submenu?: string;
}

export type MenuNode = { spec: MenuSpec } | { submenu: string; specs: MenuSpec[] };

/** The entries in order, with those of one submenu gathered. */
export function menuNodes(specs: MenuSpec[]): MenuNode[] {
	const out: MenuNode[] = [];
	const subs: Record<string, { submenu: string; specs: MenuSpec[] }> = {};
	for (const spec of specs) {
		if (!spec.submenu) out.push({ spec });
		else {
			let sub = subs[spec.submenu];
			if (!sub) out.push((sub = subs[spec.submenu] = { submenu: spec.submenu, specs: [] }));
			sub.specs.push(spec);
		}
	}
	return out;
}

export const groupOf = (node: MenuNode): string | undefined =>
	'spec' in node ? node.spec.group : node.specs[0].group;
