import type { Component } from 'svelte';

/** A tab of the bottom panel: activity, notifications, a log. Modules add them like views. */
export interface PanelDefinition {
	id: string;
	/** Already translated. */
	title: string;
	/** Any component; it is rendered with `props`. */
	component: () => Promise<{ default: Component<never> }>;
	/** Handed to the component, for words it cannot get anywhere else. */
	props?: Record<string, unknown>;
	/** Lower comes first. */
	order?: number;
	/** A number after the title, read where the tab is drawn; nothing shows for 0 or undefined. */
	count?: () => number | undefined;
	/** The panel's head has a filter field at its end; the component reads `workbench.panel.filter`. */
	filter?: boolean;
	/** Icon buttons at the end of the head, like "clear". */
	actions?: () => PanelAction[];
}

export interface PanelAction {
	id: string;
	label: string;
	icon: Component<{ class?: string }>;
	run: () => void;
}

export class PanelRegistry {
	readonly #panels: PanelDefinition[] = [];

	register(panel: PanelDefinition): () => void {
		if (this.#panels.some((p) => p.id === panel.id))
			throw new Error(`panel already registered: ${panel.id}`);
		this.#panels.push(panel);
		return () => {
			this.#panels.splice(this.#panels.indexOf(panel), 1);
		};
	}

	get(id: string): PanelDefinition | undefined {
		return this.#panels.find((p) => p.id === id);
	}

	list(): PanelDefinition[] {
		return this.#panels.toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100));
	}
}
