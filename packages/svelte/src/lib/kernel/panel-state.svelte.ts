import { toast } from '@ui-sdk/svelte/toast';
import { windowKeys, windowStorage } from '../storage/window';
import type { PanelRegistry } from './panels';

export type NoticeKind = 'success' | 'error' | 'info';

export interface Notice {
	id: number;
	kind: NoticeKind;
	text: string;
	at: number;
}

const MAX_NOTICES = 50;
const UNDO_MS = 10_000;

/** What a toast's Undo button does. Reversing must not need another confirmation. */
export interface Undo {
	label: string;
	/** Shown when reversing did not work. */
	failed: string;
	run: () => void | Promise<void>;
}

/**
 * The bottom panel: whether it is open and which panel it shows (remembered per app), and the
 * notices people were told about, so a toast that went by can be read again.
 */
export class PanelState {
	open = $state(false);
	active = $state('');
	/** What the filter field of the panel's head holds; the panel in view shows only what matches. */
	filter = $state('');
	notices = $state<Notice[]>([]);
	/** Notices added since the notifications panel was last in view. */
	unread = $state(0);
	readonly #key: string;
	readonly #panels: PanelRegistry;
	#next = 1;

	constructor(app: string, panels: PanelRegistry) {
		this.#key = windowKeys(app).panel;
		this.#panels = panels;
	}

	/** Takes over what was saved. */
	restore(raw: string | undefined) {
		try {
			const data: unknown = JSON.parse(raw ?? 'null');
			if (data && typeof data === 'object') {
				const saved = data as { open?: unknown; active?: unknown };
				this.open = saved.open === true;
				this.active = typeof saved.active === 'string' ? saved.active : '';
			}
		} catch {
			// A damaged entry just means the default layout.
		}
	}

	#save() {
		windowStorage.setItem(this.#key, JSON.stringify({ open: this.open, active: this.active }));
	}

	/** The panel shown now: the saved one if it still exists, else the first. */
	get current() {
		return this.#panels.get(this.active) ?? this.#panels.list()[0];
	}

	show(id?: string) {
		if (id && id !== this.active) this.filter = '';
		if (id) this.active = id;
		this.open = this.#panels.list().length > 0;
		this.#save();
	}
	hide() {
		this.open = false;
		this.#save();
	}
	toggle() {
		if (this.open) this.hide();
		else this.show();
	}

	/** Tells the person something happened: a toast now, and a line in the notifications panel. */
	notify(kind: NoticeKind, text: string, undo?: Undo) {
		this.notices = [{ id: this.#next++, kind, text, at: Date.now() }, ...this.notices].slice(
			0,
			MAX_NOTICES
		);
		if (!(this.open && this.current?.id === 'notifications')) this.unread++;
		// A toast with Undo stays 10 seconds: long enough to read it and decide.
		const options = undo
			? {
					duration: UNDO_MS,
					action: {
						label: undo.label,
						onAction: () =>
							void Promise.resolve(undo.run()).catch(() => this.notify('error', undo.failed))
					}
				}
			: undefined;
		if (kind === 'success') toast.success(text, options);
		else if (kind === 'error') toast.error(text, options);
		else toast(text, options);
	}
	clearNotices() {
		this.notices = [];
		this.unread = 0;
	}
	markRead() {
		this.unread = 0;
	}
}
