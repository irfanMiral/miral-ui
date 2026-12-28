import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

/** The tabs that hold a PrintSheet, so File > Print knows whether the open page has something to print. */
export class PrintSheets {
	#tabs = new SvelteMap<string, number>();

	/** Registers a sheet of the tab; returns the function that removes it. */
	add(tabId: string): () => void {
		untrack(() => this.#tabs.set(tabId, (this.#tabs.get(tabId) ?? 0) + 1));
		return () =>
			untrack(() => {
				const left = (this.#tabs.get(tabId) ?? 1) - 1;
				if (left > 0) this.#tabs.set(tabId, left);
				else this.#tabs.delete(tabId);
			});
	}

	has(tabId: string | undefined): boolean {
		return !!tabId && this.#tabs.has(tabId);
	}
}
