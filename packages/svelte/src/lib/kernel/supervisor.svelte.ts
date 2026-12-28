/** What the kernel lets a module ask for before it is switched on. The app fills it from the
 *  signed-in session: the licence of the account and the permissions of the user. */
export interface Gate {
	licensed: (licence: string) => boolean;
	can: (permission: string) => boolean;
}

export const openGate: Gate = { licensed: () => true, can: () => true };

/** What a module needs to run. Missing either one keeps it off, so the menus, views and commands
 *  of a feature an account did not buy never exist for that user. */
export interface Requires {
	licence?: string;
	permission?: string;
	/** Changing things in the module needs this one as well. Without it people read, but the
	 *  shell hides the "new" buttons of its lists. */
	write?: string;
}

export type Health = 'ok' | 'degraded' | 'failed';

export interface ModuleStatus {
	id: string;
	/** Registered, or kept off with the reason in `why`. */
	state: 'active' | 'off';
	why?: 'licence' | 'permission';
	views: string[];
	errors: number;
	lastError?: string;
	/** Slowest view load, in milliseconds. */
	slowest: number;
	health: Health;
}

/** A view that takes longer than this to load is reported as slow. */
export const LOAD_BUDGET_MS = 400;
/** After this many errors a module counts as failed, not just degraded. */
const FAILED_AFTER = 5;

/**
 * Keeps track of every module while people work: which ones are on, which views belong to them,
 * how often they broke and how slow they load. A broken view stays inside its pane; this is where
 * it is counted, so a status bar, the terminal or a log can show the health of the platform.
 */
export class Supervisor {
	// Read by status views, so it is reactive.
	#modules = $state.raw<Record<string, ModuleStatus>>({});
	// Filled while the modules register, before anything is drawn.
	/* eslint-disable svelte/prefer-svelte-reactivity */
	readonly #owner = new Map<string, string>();
	readonly #write = new Map<string, string>();
	/* eslint-enable svelte/prefer-svelte-reactivity */

	/** The permission that lets people change things on this view's pages, when its module has one. */
	writeOf(viewType: string): string | undefined {
		return this.#write.get(viewType);
	}

	declare(id: string, views: string[], off?: ModuleStatus['why'], write?: string): void {
		for (const type of views) {
			this.#owner.set(type, id);
			if (write) this.#write.set(type, write);
		}
		this.#modules = {
			...this.#modules,
			[id]: {
				id,
				state: off ? 'off' : 'active',
				why: off,
				views,
				errors: 0,
				slowest: 0,
				health: 'ok'
			}
		};
	}

	forget(id: string): void {
		const { [id]: gone, ...rest } = this.#modules;
		for (const type of gone?.views ?? []) {
			this.#owner.delete(type);
			this.#write.delete(type);
		}
		this.#modules = rest;
	}

	/** The module a view type belongs to. */
	ownerOf(viewType: string): string | undefined {
		return this.#owner.get(viewType);
	}

	/** A view threw while loading or rendering. */
	fail(viewType: string, error: unknown): void {
		this.#update(viewType, (m) => {
			const errors = m.errors + 1;
			return {
				...m,
				errors,
				lastError: error instanceof Error ? error.message : String(error),
				health: errors >= FAILED_AFTER ? 'failed' : 'degraded'
			};
		});
	}

	/** A view finished loading its code. */
	loaded(viewType: string, ms: number): void {
		this.#update(viewType, (m) => (ms > m.slowest ? { ...m, slowest: Math.round(ms) } : m));
	}

	status(id: string): ModuleStatus | undefined {
		return this.#modules[id];
	}

	/** Every module, the unhealthy ones first. */
	report(): ModuleStatus[] {
		const rank: Record<Health, number> = { failed: 0, degraded: 1, ok: 2 };
		return Object.values(this.#modules).sort(
			(a, b) => rank[a.health] - rank[b.health] || a.id.localeCompare(b.id)
		);
	}

	/** The worst health of all active modules. */
	get health(): Health {
		const all = Object.values(this.#modules).filter((m) => m.state === 'active');
		if (all.some((m) => m.health === 'failed')) return 'failed';
		return all.some((m) => m.health === 'degraded') ? 'degraded' : 'ok';
	}

	#update(viewType: string, change: (m: ModuleStatus) => ModuleStatus): void {
		const id = this.#owner.get(viewType);
		const current = id ? this.#modules[id] : undefined;
		if (id && current) this.#modules = { ...this.#modules, [id]: change(current) };
	}
}
