/** Where a command was started from. Every audit record says so. */
export type Surface = 'ui' | 'terminal' | 'agent' | 'api';

export type ConfirmLevel = 'none' | 'undo' | 'confirm' | 'typed';

/** A command on records, declared once. Buttons, bulk bars, the terminal and agents all run it. */
export interface ActionDef<Args = unknown> {
	/** `<area>.<entity>.<verb>`, such as `catalog.product.archive`. */
	id: string;
	/** Permission needed, such as `catalog.product.write`. */
	permission?: string;
	/** The entity it acts on. The terminal's `do <command> where …` picks records of it, and the
	 *  command then receives their ids. */
	entity?: string;
	confirm: ConfirmLevel;
	/** `online-only` is refused while offline; `queue` is stored and replayed later. */
	offline: 'queue' | 'online-only';
	/** The call. Returns an undo token when it can be taken back. */
	run: (args: Args) => Promise<{ undo?: () => Promise<void> } | void>;
	/** One line for what it will do, shown before a confirm and in the terminal plan. */
	plan?: (args: Args) => string;
}

export interface AuditRecord {
	command: string;
	surface: Surface;
	args: unknown;
	result: 'done' | 'failed' | 'queued' | 'refused' | 'cancelled';
	reversible: boolean;
	at: number;
	error?: string;
}

/** What the runner needs from the app; everything the runner cannot know on its own. */
export interface ActionPorts {
	can: (permission: string) => boolean;
	online: () => boolean;
	/** Asks the person. `typed` must be answered by typing the plan's text back. */
	ask: (level: 'confirm' | 'typed', plan: string) => Promise<boolean>;
	/** Tells the person it is done, with a way back when there is one. */
	notifyDone: (command: string, undo?: () => Promise<void>) => void;
	audit: (record: AuditRecord) => void;
	/** Stores a command to replay later; the key makes a replay count once. */
	enqueue: (item: { key: string; command: string; args: unknown }) => void;
	now?: () => number;
	key?: () => string;
}

export type Outcome = 'done' | 'queued' | 'refused' | 'cancelled' | 'failed';

export class ActionRunner {
	readonly #defs = new Map<string, ActionDef<never>>();
	readonly #ports: ActionPorts;

	constructor(ports: ActionPorts) {
		this.#ports = ports;
	}

	register<Args>(def: ActionDef<Args>): () => void {
		if (this.#defs.has(def.id)) throw new Error(`action already registered: ${def.id}`);
		this.#defs.set(def.id, def);
		return () => void this.#defs.delete(def.id);
	}

	get(id: string): ActionDef<never> | undefined {
		return this.#defs.get(id);
	}

	/** Whether a button for it should be on: known, permitted, and possible right now. */
	available(id: string): { ok: boolean; reason?: 'unknown' | 'permission' | 'offline' } {
		const def = this.#defs.get(id);
		if (!def) return { ok: false, reason: 'unknown' };
		if (def.permission && !this.#ports.can(def.permission))
			return { ok: false, reason: 'permission' };
		if (def.offline === 'online-only' && !this.#ports.online())
			return { ok: false, reason: 'offline' };
		return { ok: true };
	}

	/** What a run would do, for the terminal's "will archive 12 products". */
	plan<Args>(id: string, args: Args): string {
		const def = this.#defs.get(id) as ActionDef<Args> | undefined;
		return def?.plan?.(args) ?? id;
	}

	async run<Args>(id: string, args: Args, surface: Surface = 'ui'): Promise<Outcome> {
		const def = this.#defs.get(id) as ActionDef<Args> | undefined;
		const log = (result: AuditRecord['result'], error?: string) =>
			this.#ports.audit({
				command: id,
				surface,
				args,
				result,
				reversible: false,
				at: (this.#ports.now ?? Date.now)(),
				...(error ? { error } : {})
			});
		if (!def || !this.available(id).ok) {
			log('refused');
			return 'refused';
		}
		const plan = def.plan?.(args) ?? id;
		// A terminal or an agent never skips a question the screen would ask.
		if (def.confirm === 'confirm' || def.confirm === 'typed') {
			if (!(await this.#ports.ask(def.confirm, plan))) {
				log('cancelled');
				return 'cancelled';
			}
		}
		if (!this.#ports.online()) {
			this.#ports.enqueue({
				key: (this.#ports.key ?? (() => crypto.randomUUID()))(),
				command: id,
				args
			});
			log('queued');
			return 'queued';
		}
		try {
			const done = await def.run(args);
			const undo = done?.undo;
			this.#ports.audit({
				command: id,
				surface,
				args,
				result: 'done',
				reversible: !!undo,
				at: (this.#ports.now ?? Date.now)()
			});
			this.#ports.notifyDone(id, def.confirm === 'none' ? undefined : undo);
			return 'done';
		} catch (error) {
			log('failed', error instanceof Error ? error.message : String(error));
			return 'failed';
		}
	}
}
