import type { Component } from 'svelte';

/** What a view component receives. `active` is false while its tab is hidden but alive. */
export interface ViewProps {
	/** Values from the address pattern, like `{ id: '…' }` for `/customers/:id`. */
	params: Record<string, string>;
	/** The query string of the address (paging, search, filters). */
	query: URLSearchParams;
	active: boolean;
	/** The tab the view lives in; views use it to report unsaved changes. */
	tabId: string;
}

export interface ViewDefinition {
	/** Stable id, like `sales.customer.detail`. */
	type: string;
	/** Address pattern: static segments and `:name` parameters, like `/customers/:id`. */
	pattern: string;
	/** Tab title before the view has loaded its data (already translated). */
	title: (params: Record<string, string>) => string;
	/** Loaded on first use, so an app starts with only the views it shows. */
	/** A view takes `ViewProps`, or none at all when it needs nothing from them. */
	component: () => Promise<{ default: Component<never> }>;
	/** The page in its narrow form, for a list's quick look: state, facts and main actions of the record.
	 *  Without it the quick look shows `component` itself, embedded. */
	quick?: () => Promise<{ default: Component<never> }>;
	/** Asks for the page's data while its link is pointed at. The answer has to end up in a cache that
	 *  the page reads from. */
	prepare?: (params: Record<string, string>, query: URLSearchParams) => void;
}

export interface ResolvedView {
	definition: ViewDefinition;
	params: Record<string, string>;
	query: URLSearchParams;
}

interface Compiled {
	definition: ViewDefinition;
	segments: string[];
	/** Static segments rank before parameters, so `/customers/new` beats `/customers/:id`. */
	score: number[];
}

const segmentsOf = (path: string) => path.split('/').filter(Boolean);

export class ViewRegistry {
	readonly #views: Compiled[] = [];

	register(definition: ViewDefinition): () => void {
		if (this.#views.some((v) => v.definition.type === definition.type)) {
			throw new Error(`view already registered: ${definition.type}`);
		}
		const segments = segmentsOf(definition.pattern);
		const compiled: Compiled = {
			definition,
			segments,
			score: segments.map((s) => (s.startsWith(':') ? 0 : 1))
		};
		this.#views.push(compiled);
		// More specific patterns first: compare segment by segment, static before parameter.
		this.#views.sort((a, b) => {
			for (let i = 0; i < Math.max(a.score.length, b.score.length); i++) {
				const diff = (b.score[i] ?? -1) - (a.score[i] ?? -1);
				if (diff) return diff;
			}
			return 0;
		});
		return () => {
			const at = this.#views.indexOf(compiled);
			if (at >= 0) this.#views.splice(at, 1);
		};
	}

	get(type: string): ViewDefinition | undefined {
		return this.#views.find((v) => v.definition.type === type)?.definition;
	}

	all(): ViewDefinition[] {
		return this.#views.map((v) => v.definition);
	}

	/** Finds the view for an address (path and optional query), or null for an unknown page. */
	resolve(url: string): ResolvedView | null {
		const [pathAndQuery] = url.split('#');
		const [path, search = ''] = pathAndQuery.split('?');
		const parts = segmentsOf(path);
		for (const { definition, segments } of this.#views) {
			if (segments.length !== parts.length) continue;
			const params: Record<string, string> = {};
			let ok = true;
			for (let i = 0; i < segments.length && ok; i++) {
				if (segments[i].startsWith(':')) {
					try {
						params[segments[i].slice(1)] = decodeURIComponent(parts[i]);
					} catch {
						ok = false;
					}
				} else ok = segments[i] === parts[i];
			}
			if (ok) return { definition, params, query: new URLSearchParams(search) };
		}
		return null;
	}

	/** The address of a view with these parameters. */
	url(type: string, params: Record<string, string> = {}, query?: URLSearchParams): string {
		const definition = this.get(type);
		if (!definition) throw new Error(`unknown view: ${type}`);
		const path =
			'/' +
			segmentsOf(definition.pattern)
				.map((s) => {
					if (!s.startsWith(':')) return s;
					const value = params[s.slice(1)];
					if (value === undefined) throw new Error(`view ${type} needs "${s.slice(1)}"`);
					return encodeURIComponent(value);
				})
				.join('/');
		const search = query?.toString();
		return search ? `${path}?${search}` : path;
	}
}
