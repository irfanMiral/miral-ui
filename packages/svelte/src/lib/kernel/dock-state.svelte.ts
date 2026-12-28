import type { Component } from 'svelte';

type Icon = Component<{ class?: string; 'aria-hidden'?: 'true' }>;

/** One thing the app keeps in the window's right panel, like the tickets. */
export interface DockEntry {
	id: string;
	label: string;
	icon: Icon;
	/** Shown on its button, like unread tickets; nothing at 0 or when left out. */
	count?: number;
	view: Component;
}

/**
 * The window's right panel. It belongs to the window, not to a tab: what is open there stays as it is
 * while tabs change. Without entries there is no panel and no button for it.
 */
export class DockState {
	entries = $state.raw<DockEntry[]>([]);
	open = $state(false);
	/** The panel takes the width of the window, but for a strip of the page. */
	wide = $state(false);
	#picked = $state('');

	/** The entry in front: the one last picked, else the first. */
	get active(): DockEntry | undefined {
		return this.entries.find((entry) => entry.id === this.#picked) ?? this.entries[0];
	}

	set(entries: DockEntry[]) {
		this.entries = entries;
	}

	show(id: string) {
		this.#picked = id;
		this.open = true;
	}

	toggleWide() {
		this.wide = !this.wide;
	}

	toggle(open = !this.open) {
		if (this.entries.length > 0) this.open = open;
	}
}
