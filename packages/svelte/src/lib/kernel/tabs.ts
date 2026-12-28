/**
 * The tab model of the shell, as plain functions over an immutable state. The reactive wrapper
 * (`TabManager`) and the tests both use these, so the rules live in one place.
 *
 * A tab is a page the person keeps open: a URL and the title the page set. Pinned tabs sit first and survive "close others".
 */
export interface Tab {
	id: string;
	/** Path and query of the app, always starting with a single `/`. */
	url: string;
	title: string;
	pinned: boolean;
	/** Id of the tab this one was opened from, or ''. Closing it goes back there. */
	opener: string;
	/** Only looked at so far: the next page that is opened takes its place. A change in it, or a double
	 *  press on the tab, keeps it. */
	preview?: true;
	/** Which editor group shows it: 0 is the first, 1 the one that a split adds. */
	group: Group;
}

export type Group = 0 | 1;
export type Orientation = 'row' | 'column';

export interface TabsState {
	tabs: Tab[];
	/** Id of the active tab, or '' when none is open. */
	active: string;
	/** Most recently closed first, for "reopen closed tab". */
	closed: Tab[];
	/** The tab each group shows. The group of `active` has the focus. */
	visible: [string, string];
	/** `row` puts the second group beside the first, `column` below it. */
	orientation: Orientation;
	/** Share of the space the first group takes, between MIN_RATIO and 1 - MIN_RATIO. */
	ratio: number;
}

export const MIN_RATIO = 0.15;
export const setRatio = (state: TabsState, ratio: number): TabsState => {
	const next = Math.min(1 - MIN_RATIO, Math.max(MIN_RATIO, ratio));
	return Number.isFinite(next) && next !== state.ratio ? { ...state, ratio: next } : state;
};

export const MAX_TABS = 30;
const MAX_CLOSED = 10;

export const emptyTabs = (): TabsState => ({
	tabs: [],
	active: '',
	closed: [],
	visible: ['', ''],
	orientation: 'row',
	ratio: 0.5
});

export const tabsOf = (state: TabsState, group: Group): Tab[] =>
	state.tabs.filter((t) => t.group === group);

export const isSplit = (state: TabsState): boolean => state.tabs.some((t) => t.group === 1);

/** Makes the groups consistent after any change: no empty first group, each group shows one of
 *  its own tabs, and the focused tab is the one its group shows. */
function settle(state: TabsState): TabsState {
	let tabs = state.tabs;
	if (!tabs.some((t) => t.group === 0) && tabs.some((t) => t.group === 1)) {
		tabs = tabs.map((t) => ({ ...t, group: 0 }));
	}
	const shows = (g: Group): string => {
		const wanted = state.visible[g];
		const own = tabs.filter((t) => t.group === g);
		return own.find((t) => t.id === wanted)?.id ?? own[0]?.id ?? '';
	};
	const visible: [string, string] = [shows(0), shows(1)];
	const focus = tabs.find((t) => t.id === state.active);
	let active = state.active;
	if (focus) visible[focus.group] = focus.id;
	else active = visible[0];
	return { ...state, tabs, visible, active };
}

/** Keeps stored or typed URLs inside the app: a path, never another site or a protocol. */
export function safeUrl(url: string): string | null {
	if (!url.startsWith('/') || url.startsWith('//') || url.includes('\\')) return null;
	return url;
}

const newTab = (id: string, url: string, title: string, opener: string, group: Group): Tab => ({
	id,
	url,
	title,
	pinned: false,
	opener,
	group
});

/** Pinned tabs first, keeping the order inside each group. */
const grouped = (tabs: Tab[]): Tab[] => [
	...tabs.filter((t) => t.pinned),
	...tabs.filter((t) => !t.pinned)
];

function withTab(state: TabsState, tab: Tab, active: boolean, after?: string): TabsState {
	const home = state.tabs.find((t) => t.id === (after ?? state.active));
	tab = { ...tab, group: home?.group ?? 0 };
	const tabs = [...state.tabs];
	const at = after ? tabs.findIndex((t) => t.id === after) : -1;
	tabs.splice(at >= 0 ? at + 1 : tabs.length, 0, tab);
	// A full strip drops the oldest tab that is neither pinned nor the one being shown.
	const keep = active ? tab.id : state.active;
	while (tabs.length > MAX_TABS) {
		const drop = tabs.findIndex((t) => !t.pinned && t.id !== keep && t.id !== tab.id);
		if (drop < 0) break;
		tabs.splice(drop, 1);
	}
	return settle({ ...state, tabs: grouped(tabs), active: active ? tab.id : state.active });
}

export interface OpenOptions {
	title?: string;
	/** Open next to the tab it came from instead of at the end. */
	after?: string;
	/** Do not switch to it (middle click on a link). */
	background?: boolean;
	/** Open a second tab even when the URL is already open. */
	duplicate?: boolean;
	/** Open it to look at: it takes the place of the page that was last opened this way. */
	preview?: boolean;
}

const kept = ({ preview: _, ...tab }: Tab): Tab => tab;

/** The tab stays open from now on. */
export function keep(state: TabsState, id: string): TabsState {
	if (!state.tabs.some((t) => t.id === id && t.preview)) return state;
	return { ...state, tabs: state.tabs.map((t) => (t.id === id ? kept(t) : t)) };
}

/** Puts a page to look at in the place of the one before it, in the group that has the focus. */
function swapPreview(state: TabsState, tab: Tab): TabsState | undefined {
	const group = state.tabs.find((t) => t.id === state.active)?.group ?? 0;
	const old = state.tabs.find((t) => t.preview && t.group === group);
	if (!old) return undefined;
	const opener = tab.opener === old.id ? old.opener : tab.opener;
	return settle({
		...state,
		tabs: state.tabs.map((t) => (t.id === old.id ? { ...tab, opener, group } : t)),
		active: tab.id
	});
}

export function open(
	state: TabsState,
	url: string,
	newId: () => string,
	options: OpenOptions = {}
): TabsState {
	const safe = safeUrl(url);
	if (!safe) return state;
	const existing = options.duplicate ? undefined : state.tabs.find((t) => t.url === safe);
	if (existing) return options.background ? state : activate(state, existing.id);
	const tab = newTab(newId(), safe, options.title ?? safe, options.after ?? state.active, 0);
	if (options.preview && !options.background) {
		tab.preview = true;
		const swapped = swapPreview(state, tab);
		if (swapped) return swapped;
	}
	return withTab(state, tab, !options.background, options.after ?? state.active);
}

export function activate(state: TabsState, id: string): TabsState {
	return state.tabs.some((t) => t.id === id) ? settle({ ...state, active: id }) : state;
}

/** The router moved: the active tab now shows this page. Opens a first tab when there is none. */
export function navigate(
	state: TabsState,
	url: string,
	title: string,
	newId: () => string
): TabsState {
	const safe = safeUrl(url);
	if (!safe) return state;
	if (!state.active) return open(state, safe, newId, { title });
	// The same page is one tab: when another tab shows it, that one comes forward.
	const other = state.tabs.find((t) => t.url === safe && t.id !== state.active);
	if (other) return activate(state, other.id);
	return {
		...state,
		tabs: state.tabs.map((t) =>
			t.id === state.active
				? // A tab that is already there keeps its name: the page may have given it the record's.
					t.url === safe
					? t
					: { ...t, url: safe, title: title || t.title }
				: t
		)
	};
}

export function retitle(state: TabsState, id: string, title: string): TabsState {
	// Views retitle on every load; an unchanged title must not look like a change. A record in the right
	// panel has no tab, so there is nothing to change either.
	const tab = state.tabs.find((t) => t.id === id);
	if (!tab || tab.title === title) return state;
	return { ...state, tabs: state.tabs.map((t) => (t.id === id ? { ...t, title } : t)) };
}

function remove(state: TabsState, ids: Set<string>): TabsState {
	const closing = state.tabs.filter((t) => ids.has(t.id));
	if (closing.length === 0) return state;
	let active = state.active;
	if (ids.has(active)) {
		// Back to the tab it was opened from; otherwise, like a browser, the tab that slides into
		// the gap, else the one before it. Stay in the same group while it has tabs left.
		const at = state.tabs.findIndex((t) => t.id === active);
		const group = state.tabs[at].group;
		const rest = state.tabs.filter((t) => !ids.has(t.id));
		const mine = rest.filter((t) => t.group === group);
		const pool = mine.length > 0 ? mine : rest;
		const opener = pool.find((t) => t.id === state.tabs[at].opener);
		const next = state.tabs.slice(at + 1).find((t) => pool.includes(t)) ?? pool[pool.length - 1];
		active = (opener ?? next)?.id ?? '';
	}
	return settle({
		...state,
		tabs: state.tabs.filter((t) => !ids.has(t.id)),
		active,
		closed: [...closing.reverse(), ...state.closed].slice(0, MAX_CLOSED)
	});
}

export const close = (state: TabsState, id: string): TabsState => remove(state, new Set([id]));

/** The tabs beside this one in its own group. The other half of a split keeps its tabs. */
const beside = (state: TabsState, id: string): Tab[] => {
	const tab = state.tabs.find((t) => t.id === id);
	return tab ? tabsOf(state, tab.group) : [];
};
const idsOf = (tabs: Tab[]) => new Set(tabs.filter((t) => !t.pinned).map((t) => t.id));

export const closeOthers = (state: TabsState, id: string): TabsState =>
	remove(state, idsOf(beside(state, id).filter((t) => t.id !== id)));

/** Every tab of the group this one is in, but for the pinned ones. */
export const closeAll = (state: TabsState, id: string): TabsState =>
	remove(state, idsOf(beside(state, id)));

export function closeToRight(state: TabsState, id: string): TabsState {
	const own = beside(state, id);
	return remove(state, idsOf(own.slice(own.findIndex((t) => t.id === id) + 1)));
}

export function reopen(state: TabsState, newId: () => string): TabsState {
	const [last, ...closed] = state.closed;
	if (!last) return state;
	return {
		...withTab({ ...state, closed }, { ...kept(last), id: newId() }, true, last.opener),
		closed
	};
}

export function pin(state: TabsState, id: string, pinned: boolean): TabsState {
	return {
		...state,
		tabs: grouped(state.tabs.map((t) => (t.id === id ? { ...kept(t), pinned } : t)))
	};
}

/** The tab `to` places into its group's strip (0 is first). A tab cannot cross the pinned
 *  boundary, so pinning stays an explicit act. */
export function move(state: TabsState, id: string, to: number): TabsState {
	const tab = state.tabs.find((t) => t.id === id);
	if (!tab) return state;
	const own = tabsOf(state, tab.group);
	const from = own.findIndex((t) => t.id === id);
	const pinnedCount = own.filter((t) => t.pinned).length;
	const low = tab.pinned ? 0 : pinnedCount;
	const high = tab.pinned ? pinnedCount - 1 : own.length - 1;
	const target = Math.min(high, Math.max(low, to));
	if (target === from) return state;
	const order = own.filter((t) => t.id !== id);
	order.splice(target, 0, kept(tab));
	return { ...state, tabs: regroup(state.tabs, tab.group, order) };
}

/** Puts a group's tabs in `order`, leaving the other group's tabs where they are. */
function regroup(all: Tab[], group: Group, order: Tab[]): Tab[] {
	const queue = [...order];
	return all.map((t) => (t.group === group ? queue.shift()! : t));
}

/** Drag and drop and "move to other group": the tab goes into `group`, before `before` when
 *  given, else last. Moving into group 1 starts a split. */
export function moveToGroup(
	state: TabsState,
	id: string,
	group: Group,
	before?: string
): TabsState {
	const tab = state.tabs.find((t) => t.id === id);
	if (!tab || before === id) return state;
	const moved = { ...kept(tab), group };
	const rest = state.tabs.filter((t) => t.id !== id);
	const at = before ? rest.findIndex((t) => t.id === before && t.group === group) : -1;
	if (at >= 0) rest.splice(at, 0, moved);
	else rest.push(moved);
	return settle({
		...state,
		tabs: grouped(rest),
		active: id,
		visible: group === 0 ? [id, state.visible[1]] : [state.visible[0], id]
	});
}

/** Shows this tab beside the current group, or below it. A group's only tab stays put. */
export function split(state: TabsState, id: string, orientation: Orientation): TabsState {
	const tab = state.tabs.find((t) => t.id === id);
	if (!tab) return state;
	if (tabsOf(state, tab.group).length < 2 && !isSplit(state)) return state;
	return moveToGroup({ ...state, orientation }, id, tab.group === 0 ? 1 : 0);
}

/** Folds everything back into one group. */
export function unsplit(state: TabsState): TabsState {
	return settle({
		...state,
		tabs: state.tabs.map((t) => ({ ...(t.group === 1 ? kept(t) : t), group: 0 }))
	});
}

/** The tab `step` places away from the active one inside its group, wrapping around. */
export function neighbour(state: TabsState, step: number): string {
	const focus = state.tabs.find((t) => t.id === state.active);
	if (!focus) return '';
	const own = tabsOf(state, focus.group);
	const at = own.findIndex((t) => t.id === state.active);
	const n = own.length;
	return own[(((at + step) % n) + n) % n].id;
}

/** What goes into storage. Closed tabs stay out: a new session starts with an empty history. */
export function serialize(state: TabsState): string {
	return JSON.stringify({
		tabs: state.tabs,
		active: state.active,
		visible: state.visible,
		orientation: state.orientation,
		ratio: state.ratio
	});
}

/** What the server needs to draw the strip, in at most `room` characters of a cookie. A strip too
 *  long for it loses its last tabs, which are out of sight anyway; the browser adds them. */
export function snapshot(state: TabsState, room: number): string {
	const { active, visible, orientation, ratio } = state;
	const tabs = state.tabs.map(({ id, url, title, pinned, preview, group }) => ({
		id,
		url,
		title,
		...(pinned && { pinned }),
		...(preview && { preview }),
		...(group && { group })
	}));
	for (; tabs.length > 0; tabs.pop()) {
		const text = JSON.stringify({ tabs, active, visible, orientation, ratio });
		if (encodeURIComponent(text).length <= room) return text;
	}
	return '';
}

/** Reads storage defensively: a tampered or old value yields an empty strip, never an error. */
export function restore(raw: string | null): TabsState {
	if (!raw) return emptyTabs();
	try {
		const data: unknown = JSON.parse(raw);
		if (typeof data !== 'object' || data === null) return emptyTabs();
		const { tabs, active, visible, orientation, ratio } = data as {
			ratio?: unknown;
			tabs?: unknown;
			active?: unknown;
			visible?: unknown;
			orientation?: unknown;
		};
		if (!Array.isArray(tabs)) return emptyTabs();
		const clean: Tab[] = [];
		const seen = new Set<string>();
		for (const item of tabs.slice(0, MAX_TABS) as Record<string, unknown>[]) {
			const url = typeof item?.url === 'string' ? safeUrl(item.url) : null;
			const id = typeof item?.id === 'string' ? item.id : '';
			if (!url || !id || seen.has(id)) continue;
			seen.add(id);
			clean.push({
				id,
				url,
				title: typeof item.title === 'string' ? item.title.slice(0, 120) : url,
				pinned: item.pinned === true,
				...(item.preview === true && item.pinned !== true && { preview: true as const }),
				opener: typeof item.opener === 'string' ? item.opener : '',
				group: item.group === 1 ? 1 : 0
			});
		}
		const first = clean[0]?.id ?? '';
		const shown = Array.isArray(visible) ? visible : [];
		return settle({
			tabs: grouped(clean),
			active: typeof active === 'string' && seen.has(active) ? active : first,
			closed: [],
			visible: [String(shown[0] ?? ''), String(shown[1] ?? '')],
			orientation: orientation === 'column' ? 'column' : 'row',
			ratio: typeof ratio === 'number' ? setRatio(emptyTabs(), ratio).ratio : 0.5
		});
	} catch {
		return emptyTabs();
	}
}
