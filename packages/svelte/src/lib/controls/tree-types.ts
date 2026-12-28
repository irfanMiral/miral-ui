import type { Component } from 'svelte';

type Icon = Component<{ class?: string; 'aria-hidden'?: 'true' }>;

export interface TreeNode {
	id: string;
	label: string;
	icon?: Icon;
	/** Makes the item a link to a page. */
	href?: string;
	/** At the end of the row, like how many things it holds. */
	badge?: string | number;
	/** More about the item, shown while the pointer rests on the row. */
	title?: string;
	/** Stands out from the rows around it, like something unread. */
	strong?: boolean;
	/** Left out for something that can hold nothing. An empty list is an empty folder. */
	children?: TreeNode[];
}

/** A button on the row that is pointed at, and an entry of its right click menu. */
export interface TreeAction {
	id: string;
	label: string;
	icon?: Icon;
	/** Only in the menu, not on the row. */
	menuOnly?: boolean;
	run: () => unknown;
}
