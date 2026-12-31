import type { Snippet } from 'svelte';
import { getContext, setContext, untrack } from 'svelte';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { deviceStorage } from '../storage/person';
import { windowKeys, windowStorage } from '../storage/window';
import * as t from './tabs';

const KEY = Symbol('miral.tabs');
/** A browser drops a cookie over 4 KB, and every request carries it. */
const COOKIE_ROOM = 3000;

/** `randomUUID` exists only on HTTPS and localhost; a LAN preview over plain HTTP needs this. */
function tabId(): string {
	if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
	const bytes = crypto.getRandomValues(new Uint8Array(12));
	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The tabs with unsaved work. A page that is changed is no longer only looked at, so its tab stays. */
class DirtyTabs extends SvelteSet<string> {
	readonly #changed: (id: string) => void;
	constructor(changed: (id: string) => void) {
		super();
		this.#changed = changed;
	}
	override add(id: string) {
		super.add(id);
		this.#changed?.(id);
		return this;
	}
}

/**
 * The open tabs of one app, as reactive state that is saved to the browser as it changes.
 * Create one per app in the root layout and pass it to `AppShell`; never at module level, because
 * module state would be shared between visitors on the server.
 */
export class TabManager {
	state = $state<t.TabsState>(t.emptyTabs());
	readonly #storageKey: string;
	readonly #app: string;
	readonly #cookie: string;
	readonly #newId: () => string;
	#drawn = '';
	#ready = false;

	/** @param app Names the storage entry, so two apps on one address keep separate strips. */
	constructor(app: string, newId: () => string = tabId) {
		this.#storageKey = `miral.tabs.${app}`;
		this.#app = app;
		this.#cookie = windowKeys(app).tabs;
		this.#newId = newId;
	}

	get tabs() {
		return this.state.tabs;
	}
	get active() {
		return this.state.tabs.find((tab) => tab.id === this.state.active);
	}
	get canReopen() {
		return this.state.closed.length > 0;
	}

	/** The strip as the cookie has it, for the first paint. */
	restore(raw: string | undefined) {
		this.state = t.restore(raw ?? null);
	}

	/** Reads the whole saved strip. Call once in the browser, before the first navigation is recorded. */
	load() {
		const saved = deviceStorage.getItem(this.#storageKey);
		if (saved) this.state = t.restore(saved);
		this.#ready = true;
		for (const key of Object.values(windowKeys(this.#app))) windowStorage.dropOthers(key);
		this.#saveForServer();
	}

	#saveForServer() {
		const next = t.snapshot(this.state, COOKIE_ROOM);
		if (next === this.#drawn) return;
		this.#drawn = next;
		windowStorage.setItem(this.#cookie, next);
	}

	#set(next: t.TabsState) {
		if (next === this.state) return;
		this.state = next;
		if (!this.#ready) return;
		deviceStorage.setItem(this.#storageKey, t.serialize(next));
		this.#saveForServer();
	}

	open = (url: string, options?: t.OpenOptions) =>
		this.#set(t.open(this.state, url, this.#newId, options));
	activate = (id: string) => this.#set(t.activate(this.state, id));
	/** A tab that was only looked at stays open from now on. */
	keep = (id: string) => this.#set(t.keep(this.state, id));
	navigate = (url: string, title: string) =>
		this.#set(t.navigate(this.state, url, title, this.#newId));
	retitle = (id: string, title: string) => this.#set(t.retitle(this.state, id, title));
	/** The tab being dragged, or ''. Panes show their drop targets while this is set. */
	dragging = $state('');
	/** Tabs with unsaved work. Views report here; closing such a tab asks first. */
	/** What a page shows after the title of its tab, like the state of a record. */
	readonly marks = new SvelteMap<string, Snippet>();
	readonly dirty: SvelteSet<string> = new DirtyTabs((id) => untrack(() => this.keep(id)));
	/** Asks the person whether to throw the unsaved work of the pages with these titles away. Without
	 *  one, closing is free. */
	guard?: (titles: string[]) => boolean | Promise<boolean>;

	/** Whether a page that is shown outside the strip, such as beside a list, may go away. */
	async mayLeave(id: string, title: string): Promise<boolean> {
		if (!this.dirty.has(id) || !this.guard) return true;
		return this.guard([title]);
	}

	/** Applies a close after the guard agreed; tabs that went away stop being dirty. */
	async #closing(next: t.TabsState): Promise<void> {
		const gone = this.state.tabs.filter((tab) => !next.tabs.some((other) => other.id === tab.id));
		const unsaved = gone.filter((tab) => this.dirty.has(tab.id));
		if (unsaved.length > 0 && this.guard && !(await this.guard(unsaved.map((tab) => tab.title))))
			return;
		for (const tab of gone) this.dirty.delete(tab.id);
		// The strip may have changed while the question was open, so close against the current one.
		let state = this.state;
		for (const tab of gone) state = t.close(state, tab.id);
		this.#set(state);
	}

	close = (id: string) => this.#closing(t.close(this.state, id));
	closeOthers = (id: string) => this.#closing(t.closeOthers(this.state, id));
	closeAll = (id: string) => this.#closing(t.closeAll(this.state, id));
	closeToRight = (id: string) => this.#closing(t.closeToRight(this.state, id));
	reopen = () => this.#set(t.reopen(this.state, this.#newId));
	pin = (id: string, pinned: boolean) => this.#set(t.pin(this.state, id, pinned));
	move = (id: string, to: number) => this.#set(t.move(this.state, id, to));

	get split() {
		return t.isSplit(this.state);
	}
	get orientation() {
		return this.state.orientation;
	}
	/** Tabs of one editor group, in strip order. */
	inGroup = (group: t.Group) => t.tabsOf(this.state, group);
	/** The tab a group shows. */
	shownIn = (group: t.Group) => this.state.tabs.find((tab) => tab.id === this.state.visible[group]);
	/** Splits a tab off into the other group; `orientation` says beside (row) or below (column). */
	splitOff = (id: string, orientation: t.Orientation = this.state.orientation) =>
		this.#set(t.split(this.state, id, orientation));
	/** Drops a tab into a group, before another tab when given. Also used by drag and drop. */
	moveToGroup = (id: string, group: t.Group, before?: string) =>
		this.#set(t.moveToGroup(this.state, id, group, before));
	get ratio() {
		return this.state.ratio;
	}
	setRatio = (ratio: number) => this.#set(t.setRatio(this.state, ratio));
	unsplit = () => this.#set(t.unsplit(this.state));

	/** Id of the tab `step` places from the active one; the shell switches to it. */
	neighbour = (step: number) => t.neighbour(this.state, step);
}

export const setTabs = (manager: TabManager) => setContext(KEY, manager);
export const getTabs = () => getContext<TabManager>(KEY);
