import type { Component } from 'svelte';

/** A small button at the end of a row, there while the row is pointed at or has the keyboard. The
 *  cards of a phone always have it, or a menu when there are several. */
export interface RowAction {
	id: string;
	/** Its tooltip and its name for screen readers. */
	label: string;
	icon: Component<{ class?: string }>;
	/** Drawn as a warning when it asks first. */
	danger?: boolean;
	/** Asks this first; the action runs only after a yes. */
	confirm?: string;
	/** Stays a button of the row; of the rest only the first ones do, up to three in all, and the others
	 *  go into a "..." menu. */
	primary?: boolean;
	/** The list loads again when it is done. */
	run: () => void | Promise<void>;
}
