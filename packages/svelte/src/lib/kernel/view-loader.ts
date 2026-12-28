import type { Component } from 'svelte';
import type { Supervisor } from './supervisor.svelte';
import type { ViewDefinition } from './views';

type ViewModule = { default: Component<never> };

/** Loads the code of views, each once. Tabs, the pane beside a list and links about to be pressed
 *  share it, so a page that was only pointed at opens without waiting for its code. */
export class ViewLoader {
	readonly #loads = new Map<string, Promise<ViewModule>>();
	readonly #supervisor: Supervisor;

	constructor(supervisor: Supervisor) {
		this.#supervisor = supervisor;
	}

	load(definition: ViewDefinition): Promise<ViewModule> {
		const known = this.#loads.get(definition.type);
		if (known) return known;
		const started = performance.now();
		const loading = definition.component();
		loading.then(
			() => this.#supervisor.loaded(definition.type, performance.now() - started),
			// A failed load must not be remembered, or the view could never open until a reload.
			(error) => {
				this.#loads.delete(definition.type);
				this.#supervisor.fail(definition.type, error);
			}
		);
		this.#loads.set(definition.type, loading);
		return loading;
	}
}
