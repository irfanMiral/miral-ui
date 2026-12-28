import { resizableStorageKey } from '@ui-sdk/svelte/resizable';
import { keepCookie, owned } from './person';
import { readPreference } from './preferences';

/**
 * How a person left the window of one app: its bars, sizes, bottom panel and tabs. Cookies of that
 * app hold it, per person, so the server draws the window as it was and nothing moves after load.
 * The values are raw: the part that owns one reads it, on the server and in the browser alike.
 */
export interface SavedWindow {
	/** A phone asked, so the server draws the phone layout. */
	phone?: boolean;
	sidebar?: string;
	/** The width of the right panel, in percent. The page in front decides whether it is open. */
	side?: string;
	bottom?: string;
	bars?: string;
	panel?: string;
	tabs?: string;
	/** The headings of the explorer a person folded or opened, as `heading=0|1` pairs. */
	folds?: string;
	/** How the open sections of the explorer share its height, as `section=pixels` pairs. */
	sizes?: string;
	/** How wide the quick look of a list is, in rem. */
	quick?: string;
	/** The menu section that stayed open after the last tab was closed; none while a tab is open. */
	section?: string;
}

/** The cookie of each part, for the app with this id. */
export const windowKeys = (id: string) => ({
	sidebar: resizableStorageKey(id),
	side: `miral-side-${id}`,
	bottom: resizableStorageKey(`${id}-panel`),
	bars: `miral-bars-${id}`,
	panel: `miral-panel-${id}`,
	tabs: `miral-tabs-${id}`,
	folds: `miral-folds-${id}`,
	sizes: `miral-sizes-${id}`,
	quick: `miral-quick-${id}`,
	section: `miral-section-${id}`
});

/** Reads the window from a request, for `session.window`. `id` is the one `WorkbenchApp` has. */
export function savedWindow(id: string, headers: Headers): SavedWindow {
	const cookies = headers.get('cookie');
	const parts = Object.entries(windowKeys(id)).map(([part, key]) => [
		part,
		readPreference(key, cookies)
	]);
	return {
		...(Object.fromEntries(parts) as SavedWindow),
		phone: /Mobi/.test(headers.get('user-agent') ?? '')
	};
}

/** The same in the browser, for an app without a server of its own. */
export const browserWindow = (id: string): SavedWindow =>
	typeof document === 'undefined'
		? {}
		: savedWindow(id, new Headers({ cookie: document.cookie, 'user-agent': navigator.userAgent }));

/** Storage in the shape ui-sdk wants, kept in cookies of this app alone. */
export const windowStorage = {
	getItem: (key: string) => readPreference(key, document.cookie) ?? null,
	setItem: keepCookie,
	/** Drops this value of everybody else: every request carries all cookies, and there is a limit. */
	dropOthers(key: string) {
		for (const part of document.cookie.split(';')) {
			const name = part.split('=')[0].trim();
			if (name.startsWith(`${key}.`) && name !== owned(key))
				document.cookie = `${name}=; path=/; max-age=0`;
		}
	}
};

/** One panel's share of a saved Resizable layout, in percent. `panels` are the ids in order. */
export function savedShare(raw: string | undefined, panels: string, at: number) {
	try {
		const layout = (JSON.parse(raw ?? '{}') as Record<string, unknown> | null)?.[panels];
		const size: unknown = Array.isArray(layout) ? layout[at] : undefined;
		return typeof size === 'number' && size >= 0 && size <= 100 ? size : undefined;
	} catch {
		return undefined;
	}
}

/** The three columns of the window, in the order `FRAME` has them. */
export const FRAME = 'sidebar,main,side';

/** Storage for the window's columns. The right panel is saved folded, because it opens with the page
 *  that uses it, and its width is saved on its own. */
export const frameStorage = (id: string) => ({
	getItem: windowStorage.getItem,
	setItem(key: string, raw: string) {
		const { [FRAME]: columns, ...rest } = JSON.parse(raw) as Record<string, number[]>;
		if (!columns) return windowStorage.setItem(key, raw);
		const [sidebar, main, side] = columns;
		if (side > 0) windowStorage.setItem(windowKeys(id).side, side.toFixed(2));
		windowStorage.setItem(key, JSON.stringify({ ...rest, [FRAME]: [sidebar, main + side, 0] }));
	}
});

/** The width the right panel had, or the usual one. */
export function sideWidth(id: string): `${number}%` | `${number}px` {
	const share = Number(windowStorage.getItem(windowKeys(id).side));
	return share > 0 && share < 100 ? `${share}%` : '440px';
}

/** The list and the quick look beside it, in the order `QUICK` has them. */
export const QUICK = 'list,quick';

/** Storage for the quick look of a list. It is saved folded, because it opens with a row, and its
 *  width is saved on its own. */
export const quickStorage = (id: string) => ({
	getItem: windowStorage.getItem,
	setItem(key: string, raw: string) {
		const { [QUICK]: columns, ...rest } = JSON.parse(raw) as Record<string, number[]>;
		if (!columns) return windowStorage.setItem(key, raw);
		const [list, quick] = columns;
		if (quick > 0) windowStorage.setItem(windowKeys(id).quick, quick.toFixed(2));
		windowStorage.setItem(key, JSON.stringify({ ...rest, [QUICK]: [list + quick, 0] }));
	}
});

/** The width the quick look had, or the usual one. */
export function quickWidth(id: string): `${number}%` | `${number}px` {
	const share = Number(windowStorage.getItem(windowKeys(id).quick));
	return share > 0 && share < 100 ? `${share}%` : '400px';
}
