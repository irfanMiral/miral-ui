import { SvelteSet } from 'svelte/reactivity';

const lines = ['Order 1042 paid', 'Stock of Mug is low', 'Order 1043 packed', 'Export finished'];

/** What the Log tab of the bottom panel lists; "Clear" empties it. */
export const entries = new (class {
	shown = new SvelteSet(lines);

	clear() {
		this.shown.clear();
	}
})();
