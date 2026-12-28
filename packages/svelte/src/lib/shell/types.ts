import type { Component, Snippet } from 'svelte';

type Icon = Component<{ class?: string; 'aria-hidden'?: 'true' }>;

/** A page inside a page: a saved view of a list with its count, or a folder like a category. */
export interface NavChild {
	id: string;
	/** Left out where the window does not show this part (`Workbench.shows`). */
	part?: string;
	href: string;
	label: string;
	icon?: Icon;
	/** How many things it shows, when known. */
	count?: number | (() => number | undefined);
	/** A folder has children; its `href` filters the same list. */
	children?: NavChild[];
	/** Where the children of a folder come from when they are many or change: asked the first time the
	 *  folder opens, then kept. */
	load?: () => Promise<NavChild[]>;
}

export interface NavItem {
	id: string;
	/** Left out where the window does not show this part (`Workbench.shows`). */
	part?: string;
	href: string;
	label: string;
	icon: Icon;
	/** Small count on the right, like open tickets. */
	/** A function is read where it is shown, so a live count changes the number and nothing else. */
	badge?: number | (() => number | undefined);
	/** Items with the same section, one after another, stand under this heading, closed until used.
	 *  Items without one come first: the pages people open every day. */
	section?: string;
	/** Other words people say for this page. The filter over all areas finds it by them. */
	words?: string[];
	/** Saved views and folders. Pressing one filters the same tab, it opens no other. */
	children?: NavChild[];
	/** Where the children come from, as for a `NavChild`. */
	load?: () => Promise<NavChild[]>;
}

export interface NavGroup {
	id: string;
	label?: string;
	items: NavItem[];
}

export interface PaletteItem {
	value: string;
	label: string;
	group: string;
	icon?: Icon;
	/** Extra words the search also matches, like a customer's old name. */
	keywords?: string[];
	/** The shortcut, shown at the right edge, like `Ctrl+B`. */
	hint?: string;
	/** A quiet sign at the very end: a tick for the chosen one, an eye for a part that shows or not. */
	mark?: 'check' | 'eye' | 'eye-off';
}

/** One icon in the rail and the pages its sidebar lists. */
export interface ShellModule {
	id: string;
	label: string;
	icon: Icon;
	items: NavItem[];
	/** Its own sidebar, like VS Code's extensions view, in place of the list of `items`. The items
	 *  still say which addresses belong to the module, so the rail follows the open tab. */
	panel?: Snippet;
}

/** Every word the shell itself shows; each app passes its own translations. */
export interface ShellLabels {
	appName: string;
	account: string;
	menubar: string;
	status: string;
	modules: string;
	/** The entry of the phone's bottom bar that holds the modules there is no room for. */
	moreModules: string;
	nav: string;
	/** The field at the top of the explorer that finds a page of any area. */
	filterPages: string;
	toggleSidebar: string;
	togglePanel: string;
	toggleSide: string;
	openTabs: string;
	layoutTitle: string;
	layoutVisibility: string;
	layoutMenu: string;
	layoutActivity: string;
	layoutStatus: string;
	/** The gear, and its entry for the command palette. */
	manage: string;
	commandPalette: string;
	layoutReset: string;
	layoutParts: string;
	layoutSidebar: string;
	layoutPanel: string;
	layoutZen: string;
	layoutCentered: string;
	layoutDensity: string;
	layoutSideGroup: string;
	layoutSideLeft: string;
	layoutSideRight: string;
	layoutAlignGroup: string;
	layoutAlignLeft: string;
	layoutAlignRight: string;
	layoutAlignCenter: string;
	layoutAlignJustify: string;
	layoutModes: string;
	/** Names the button that holds a page's header controls when the header is too narrow. */
	pageTools: string;
	layoutPlaceholder: string;
	fullScreen: string;
	/** Groups of the start panel under the title bar's box. */
	ways: string;
	recent: string;
	wayPages: string;
	wayCommands: string;
	wayFind: string;
	sideTitle: string;
	back: string;
	forward: string;
	refresh: string;
	drawerSidebar: string;
	paletteTitle: string;
	palettePlaceholder: string;
	commandsPlaceholder: string;
	paletteEmpty: string;
	/** "Search in Products" */
	searchIn: (where: string) => string;
	searchScopeHint: string;
	searchScopeClear: string;
	goTo: string;
	view: string;
	close: string;
	viewLoadFailed: string;
	/** Said inside a pane whose page threw while drawing, and the button that draws it again. */
	viewCrashed: string;
	viewRetry: string;
	/** The question when closing a tab that has unsaved changes. */
	unsavedTitle: string;
	unsavedBody: string;
	discard: string;
	keepEditing: string;
	contextMenu: string;
	panels: string;
	closePanel: string;
	maximisePanel: string;
	restorePanel: string;
	resizePanel: string;
	/** The placeholder of the filter field in the bottom panel's head. */
	filterPanel: string;
	/** The icon that folds everything of a section of the explorer. */
	collapseAll?: string;
	/** The status bar button that opens the notifications. */
	notifications: string;
	/** Tooltip of the warning in the status bar: pages of these modules threw errors. */
	moduleHealth: string;
	tabs: TabLabels;
}

/** An entry of the account or the manage menu: something to run, or a setting with its choices. */
export type MenuAction = {
	id: string;
	label: string;
	icon?: Icon;
	/** Draws a line above it. */
	separated?: boolean;
} & (
	| {
			run: () => void;
			/** Shown at the end, like `mod+shift+p`. The command itself owns the key. */
			shortcut?: string;
	  }
	| {
			choices: { value: string; label: string }[];
			value: string;
			choose: (value: string) => void;
	  }
);

export interface Crumb {
	label: string;
	href?: string;
}

/** Every word the tab strip shows, so each app passes its own translations. */
export interface TabLabels {
	tabs: string;
	newTab: string;
	allTabs: string;
	close: string;
	closeOthers: string;
	closeAll: string;
	closeToRight: string;
	pin: string;
	unpin: string;
	/** Keeps a tab that was only looked at. */
	keepOpen: string;
	/** Said of a tab whose place the next page takes. */
	preview: string;
	moveLeft: string;
	moveRight: string;
	reopen: string;
	untitled: string;
	/** Said of a tab with changes that are not saved. */
	unsaved: string;
	splitRight: string;
	splitDown: string;
	/** Moves a tab into the other group of a split. */
	moveGroup: string;
	/** Folds a split back into one group. */
	joinGroups: string;
	/** Drop target text while dragging a tab over an editor. */
	dropHere: string;
	resizeGroups: string;
}
