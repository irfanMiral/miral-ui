import { getContext, setContext, tick } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { TabManager } from './tab-manager.svelte';
import { CommandRegistry, type Command } from './commands';
import { ContextKeys } from './context';
import { anchorOf, type ContextTarget } from './context-menu';
import { KeybindingService, type KeyEventLike } from './keybindings';
import { MenuRegistry } from './menus';
import { PanelState } from './panel-state.svelte';
import { PanelRegistry, type PanelDefinition } from './panels';
import { Preloader } from './preloader';
import { DockState } from './dock-state.svelte';
import { FormBars, type FormBar } from './form-bars.svelte';
import { PrintSheets } from './print-sheets.svelte';
import { Supervisor, openGate, type Gate, type Requires } from './supervisor.svelte';
import { ViewLoader } from './view-loader';
import { ViewRegistry, type ViewDefinition } from './views';

const KEY = Symbol('miral.workbench');

/** A feature of an app: the views it adds and the commands people can run. */
export interface Module {
	id: string;
	/** What it needs: the licence of the account and the permission of the user. Without them the
	 *  module is not registered at all, so nothing of it shows. */
	requires?: Requires;
	views?: ViewDefinition[];
	/** Tabs of the bottom panel. */
	panels?: PanelDefinition[];
	/** A list, or a function when a command needs the workbench to act (open a page, say). */
	commands?: Command[] | ((workbench: Workbench) => Command[]);
}

export const defineModule = (module: Module): Module => module;

/** A page's own search, shown in the top search box while the page is active. */
export interface SearchScope {
	/** The tab that owns it. */
	tabId: string;
	/** Names the page, like "Products". */
	label: string;
	/** What is searched now. */
	value: string;
	/** Applies a new search term to the page. */
	set: (value: string) => void;
}

export type { FormBar };

/** Moves the app's router. `reset: false` comes when the page stays the same, like a list that is
 *  sorted: the keyboard then stays on what was pressed. SvelteKit's `goto` takes the same option. */
export type Navigate = (url: string, options?: { reset?: boolean }) => void;

/** `start` shows the ways to search and what was opened last; `layout` the parts of the window. */
export type PaletteMode = 'start' | 'pages' | 'commands' | 'layout';

/** What the surrounding app lets the kernel do: change the address and drive the shell's parts. */
export interface Host {
	/** Moves the router. The kernel never touches `history` itself. */
	navigate: Navigate;
	/** Opens the palette; `commands` starts it in command mode. */
	palette: (mode?: PaletteMode) => void;
	/** Folds or opens the sidebar; `open` says which. */
	toggleSidebar: (open?: boolean) => void;
	/** Shows the `context` menu at a point; the layout owns the menu itself. */
	contextMenu: (target: ContextTarget, at: { x: number; y: number }) => void;
}

/**
 * The application kernel of one browser tab: the services every part shares. Created once per
 * app in the root layout and handed down with `setWorkbench`, never kept at module level.
 */
export class Workbench {
	readonly context = new ContextKeys();
	readonly commands = new CommandRegistry(this.context);
	readonly keybindings: KeybindingService;
	readonly menus = new MenuRegistry(this.commands, this.context);
	readonly views = new ViewRegistry();
	readonly tabs: TabManager;
	readonly panels = new PanelRegistry();
	readonly panel: PanelState;
	readonly host: Host;
	/** Tracks the modules and their health while people work. */
	readonly supervisor = new Supervisor();
	readonly loader = new ViewLoader(this.supervisor);
	readonly preloader = new Preloader(this.views, this.loader);
	/** Decides which modules may run; the app sets it from the session before it loads them. */
	gate: Gate = openGate;
	/** What the top search box searches while a page with its own search is in front (a list).
	 *  Each such page registers when its tab is the active one and removes itself when it leaves. */
	search = $state<SearchScope>();
	/** The forms of each tab, whose one Save and Discard the tab's header shows. */
	readonly forms = new FormBars();
	/** The tabs with a sheet to print. */
	readonly prints = new PrintSheets();
	/** The right panel of the window: what the app offers there, whichever tab is in front. */
	readonly dock = new DockState();
	/** Says which parts of the app this person works with. A menu entry, a form field, a tab of a record
	 *  or a column of a list may carry a `part` key; what the function refuses is left out, in one place
	 *  and nowhere else. Until the app gives one, everything shows. */
	shows = $state.raw<(part: string) => boolean>(() => true);

	/** Whether something with this key, or without any, is shown. */
	has = (part?: string) => !part || this.shows(part);
	// Bookkeeping of loaded modules; nothing renders from it.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	readonly #disposers = new Map<string, (() => void)[]>();

	/** `navigate` moves the app's router. The layout fills in the palette and sidebar once it mounts. */
	constructor(
		readonly app: string,
		navigate: Navigate,
		isMac?: boolean
	) {
		this.host = {
			navigate,
			palette: () => {},
			toggleSidebar: () => {},
			contextMenu: () => {}
		};
		this.tabs = new TabManager(app);
		this.panel = new PanelState(app, this.panels);
		this.keybindings = new KeybindingService(this.commands, this.context, isMac);
	}

	/** Registers a command and its default shortcut; returns the function that removes both. */
	command(command: Command): () => void {
		const off = [this.commands.register(command)];
		if (command.keybinding) off.push(this.keybindings.bind(command.keybinding, command.id));
		if (command.menu) off.push(this.menus.place(command.menu, command.id, command.group));
		return () => off.forEach((fn) => fn());
	}

	/** Adds a module's views and commands. Loading the same module twice replaces nothing and throws. */
	use(module: Module): void {
		if (this.#disposers.has(module.id)) throw new Error(`module already loaded: ${module.id}`);
		const types = (module.views ?? []).map((v) => v.type);
		const need = module.requires;
		const why =
			need?.licence && !this.gate.licensed(need.licence)
				? 'licence'
				: need?.permission && !this.gate.can(need.permission)
					? 'permission'
					: undefined;
		this.supervisor.declare(module.id, types, why, need?.write);
		if (why) {
			this.#disposers.set(module.id, []);
			return;
		}
		const off: (() => void)[] = [];
		for (const view of module.views ?? []) off.push(this.views.register(view));
		for (const panel of module.panels ?? []) off.push(this.panels.register(panel));
		const commands =
			typeof module.commands === 'function' ? module.commands(this) : (module.commands ?? []);
		for (const command of commands) off.push(this.command(command));
		this.#disposers.set(module.id, off);
	}

	unuse(id: string): void {
		this.#disposers.get(id)?.forEach((fn) => fn());
		this.#disposers.delete(id);
		this.supervisor.forget(id);
	}

	/** Whether the person may change things on the page in this tab. Pages of a module with no
	 *  `write` permission are always open to change; the server still has the last word. */
	mayWrite(tabId: string): boolean {
		const url = this.tabs.tabs.find((t) => t.id === tabId)?.url;
		const view = url ? this.views.resolve(url) : null;
		const permission = view ? this.supervisor.writeOf(view.definition.type) : undefined;
		return !permission || this.gate.can(permission);
	}

	/** Gets a page ready that is likely to be opened next, like the one under the pointer. */
	preload(url: string): void {
		this.preloader.point(url);
	}

	/** A page is one tab, whichever way it is asked for: a page that is open is shown and goes to this
	 *  address when that differs (a saved view of a list filters the list's own tab); else a tab opens
	 *  beside the current one. That tab is there to look at: the next page takes its place, unless it is
	 *  changed or kept. A page that is left by its own link stays; `replace` is for a menu, which goes on
	 *  to the next page in the same tab. */
	open(url: string, title?: string, options: { replace?: boolean } = {}): void {
		const path = url.split('?')[0];
		const { tabs, active } = this.tabs;
		const same = (tab?: { url: string }) => tab?.url.split('?')[0] === path;
		const shown = same(active) ? active : tabs.find(same);
		if (shown) this.tabs.activate(shown.id);
		else {
			if (active && !options.replace) this.tabs.keep(active.id);
			this.tabs.open(url, {
				title: title ?? this.titleOf(url),
				after: active?.id,
				preview: true
			});
		}
		this.host.navigate(url);
	}

	/** Bumped when data changed outside the view that shows it (a status set from a context menu).
	 *  Views that load data read it inside their load effect, so they refresh. */
	revision = $state(0);
	/** The app's read cache, dropped on every invalidate so a refresh and a live change load fresh. */
	dropReads: ((scope?: string) => void) | undefined;
	/** Counts of the scopes that were invalidated alone. */
	#scopes = new SvelteMap<string, number>();
	/** What a view reads inside its load effect: it changes when everything or its own scope is invalidated. */
	revisionOf(scope?: string): number {
		return this.revision + (scope ? (this.#scopes.get(scope) ?? 0) : 0);
	}
	/** Everything on screen reads again, or with a `scope` only the views that name it: one live change
	 *  must not read the dashboard too. */
	invalidate(scope?: string): void {
		this.dropReads?.(scope);
		if (scope) this.#scopes.set(scope, (this.#scopes.get(scope) ?? 0) + 1);
		else this.refresh();
	}

	/** The app's answer to when the reads on their way are in, and whether all of them worked. */
	readsDone: (() => Promise<boolean>) | undefined;
	/** Reads everything on screen again; ready when it is there, with false when a part failed. */
	async reload(): Promise<boolean> {
		this.invalidate();
		await tick();
		return (await this.readsDone?.()) ?? true;
	}

	/** Lets the pages read again and keeps the read cache, for when the cache itself has newer data. */
	refresh(): void {
		this.revision++;
	}

	/** Opens the page in the other editor group (making one when there is only one), like VS Code's
	 *  "open to the side". */
	openToSide(url: string, title?: string): void {
		this.open(url, title);
		const tab = this.tabs.active;
		if (!tab) return;
		if (this.tabs.split) this.tabs.moveToGroup(tab.id, tab.group === 0 ? 1 : 0);
		else this.tabs.splitOff(tab.id, 'row');
		if (this.tabs.active) this.host.navigate(this.tabs.active.url);
	}

	/** Right click: shows the `context` menu for what was clicked. Commands placed in that menu
	 *  decide with `when` (over `target.*` keys) whether they apply, and receive the target. */
	contextMenu(event: MouseEvent, target: ContextTarget): void {
		event.preventDefault();
		event.stopPropagation();
		this.host.contextMenu(target, anchorOf(event));
	}

	/** Opens a tab in the background and keeps the current page. */
	openInBackground(url: string, title?: string): void {
		const path = url.split('?')[0];
		if (this.tabs.tabs.some((tab) => tab.url.split('?')[0] === path)) return;
		this.tabs.open(url, {
			title: title ?? this.titleOf(url),
			background: true,
			after: this.tabs.active?.id
		});
	}

	/** Shows an open tab, going to its page. */
	show(id: string): void {
		this.tabs.activate(id);
		if (this.tabs.active) this.host.navigate(this.tabs.active.url);
	}

	/** Closes a tab; when it was the active one, goes to the tab that takes its place. */
	async close(id: string): Promise<void> {
		const wasActive = this.tabs.active?.id === id;
		await this.tabs.close(id);
		if (wasActive && this.tabs.active) this.host.navigate(this.tabs.active.url);
		else this.leaveIfEmpty();
	}

	/** Nothing is open: leave the closed page's address, so a refresh does not bring it back. */
	leaveIfEmpty(): void {
		if (this.tabs.tabs.length > 0) return;
		this.#skipArrival = '/';
		this.host.navigate('/');
	}

	#skipArrival = '';

	/** The router reached this address (a click, back/forward, a typed URL): record it in the strip. */
	arrived(url: string, title: string, first: boolean): void {
		if (!first && this.#skipArrival) {
			const skip = this.#skipArrival;
			this.#skipArrival = '';
			if (skip === url) return;
		}
		if (first) this.tabs.open(url, { title });
		else this.tabs.navigate(url, title);
	}

	/** Facts the commands and menus can ask about; call whenever the tabs change. */
	refreshContext(): void {
		const active = this.tabs.active;
		const view = active ? this.views.resolve(active.url) : null;
		this.context.set('editor.count', this.tabs.tabs.length);
		this.context.set('editor.open', !!active);
		this.context.set('editor.tab', active?.id);
		this.context.set('editor.type', view?.definition.type);
		this.context.set('editor.pinned', active?.pinned ?? false);
		this.context.set('editor.split', this.tabs.split);
		this.context.set('dock.offered', this.dock.entries.length > 0);
		this.context.set('panel.open', this.panel.open);
		this.context.set('editor.group', active?.group ?? 0);
		this.context.set('editor.canReopen', this.tabs.canReopen);
		this.context.set('editor.printable', this.prints.has(active?.id));
		this.context.set('editor.dirty', !!active && !!this.forms.of(active.id)?.dirty);
		this.context.set(
			'editor.anyDirty',
			this.tabs.tabs.some((tab) => this.forms.of(tab.id)?.dirty)
		);
	}

	/** Call from a window `keydown`. */
	handleKey(event: KeyEventLike): boolean {
		return this.keybindings.handle(event);
	}

	/** The menu's word for an address; the app frame sets it. One view can serve several menu pages
	 *  (`/store/:kind`), and then only the menu knows what each is called. */
	menuTitle: (path: string) => string | undefined = () => undefined;

	/** What a tab for this address is called: the menu's word, else the view's own title. */
	titleOf(url: string): string | undefined {
		const named = this.menuTitle(url.split('?')[0]);
		if (named) return named;
		const resolved = this.views.resolve(url);
		return resolved?.definition.title(resolved.params);
	}
}

export const setWorkbench = (workbench: Workbench) => setContext(KEY, workbench);
export const getWorkbench = () => getContext<Workbench>(KEY);
