import type { Workbench } from '../kernel/workbench.svelte';
import type { NavChild, NavItem, ShellModule } from './types';

type PaletteEntry = NavChild & { icon: NavItem['icon']; entry: string; words?: string[] };

interface Options {
	workbench: Workbench;
	modules: () => ShellModule[];
	/** The router's current path. */
	path: () => string;
	/** The palette group and menu the pages are listed under. */
	goTo: () => string;
	/** The section that was open when the last tab was closed. */
	section?: string;
	/** Saves that section, or '' once a page is open again. */
	keepSection?: (id: string) => void;
	/** Runs after a page was opened from the menu or a link, such as closing a phone drawer. */
	onopened?: () => void;
}

/** The pages of the menu: which one is open, which module it belongs to, and how to open one. */
export function createPages({
	workbench,
	modules,
	path,
	goTo,
	section,
	keepSection,
	onopened
}: Options) {
	const all = $derived<NavItem[]>(modules().flatMap((module) => module.items));
	/** Every address of the menu, with the entry it stands behind: the page, its views and folders. */
	const places = $derived(
		all.flatMap((item) => [
			{ href: item.href.split('?')[0], item },
			...(item.children ?? []).flatMap(function walk(child): { href: string; item: NavItem }[] {
				return [{ href: child.href.split('?')[0], item }, ...(child.children ?? []).flatMap(walk)];
			})
		])
	);

	const covers = (href: string) =>
		href === '/' ? path() === '/' : path() === href || path().startsWith(`${href}/`);
	// The most specific page wins: on /products/import only Import is active, not Products too. With
	// every tab closed nothing is, whatever address the router is still on.
	const here = $derived(
		places
			.filter((place) => covers(place.href))
			.reduce<(typeof places)[number] | undefined>(
				(best, place) => (best && best.href.length >= place.href.length ? best : place),
				undefined
			)
	);
	const isActive = (href: string) => workbench.tabs.tabs.length > 0 && here?.item.href === href;

	// The rail only swaps the sidebar. A module picked there stays until the page changes, then the
	// sidebar follows the page again.
	let picked = $state(section);
	const shown = $derived(workbench.tabs.active && `${path()} ${workbench.tabs.active.url}`);
	$effect(() => {
		if (shown) picked = undefined;
	});
	// Closing the last tab leaves no page to follow: the section people were working in stays.
	// Not state: only read again when the tabs change.
	let last: string | undefined;
	const byId = (id?: string) => modules().find((module) => module.id === id);
	const current = $derived(
		byId(picked) ??
			modules().find((module) => module.items.some((item) => isActive(item.href))) ??
			byId(last) ??
			modules()[0]
	);
	$effect(() => {
		last = current?.id;
	});
	$effect(() => keepSection?.(shown ? '' : (current?.id ?? '')));

	/** A background tab has not rendered yet, so it borrows the name of the page it points to. */
	function titleFor(href: string, fallback?: string) {
		const resolved = workbench.views.resolve(href);
		if (resolved) return resolved.definition.title(resolved.params);
		return all.find((item) => item.href === href.split('?')[0])?.label ?? fallback;
	}

	// Every page is also a command, so the Go menu (a submenu per module) and the palette list the
	// same things. Registered during setup too, so the server renders the menu.
	const register = () => {
		const off = modules().flatMap((module) =>
			module.items.map((item) =>
				workbench.command({
					id: `go.${item.id}`,
					title: item.label,
					category: goTo(),
					menu: 'go',
					submenu: module.items.length > 1 ? module.label : undefined,
					run: () => workbench.open(item.href, item.label)
				})
			)
		);
		return () => off.forEach((fn) => fn());
	};
	let unregister = register();
	$effect(() => {
		unregister();
		unregister = register();
		return () => unregister();
	});

	return {
		/** What the palette finds: every page of the menu, and the views and folders under them. */
		get all() {
			return all.flatMap((item) => [
				{ ...item, entry: '' },
				...(item.children ?? []).flatMap(function walk(child): PaletteEntry[] {
					return [
						{ ...child, icon: child.icon ?? item.icon, entry: item.label },
						...(child.children ?? []).flatMap(walk)
					];
				})
			]);
		},
		get current() {
			return current;
		},
		pick: (id: string) => (picked = id),
		isActive,
		/** From a menu: the page takes the place of the one that was only looked at. */
		open: (href: string, title?: string) => {
			const done = workbench.open(href, titleFor(href, title), { replace: true });
			onopened?.();
			return done;
		},
		/** From a link inside a page: the page that has the link stays. */
		follow: (href: string, title?: string) => {
			const done = workbench.open(href, titleFor(href, title));
			onopened?.();
			return done;
		},
		openInBackground: (href: string, title?: string) => {
			const done = workbench.openInBackground(href, titleFor(href, title));
			onopened?.();
			return done;
		}
	};
}

export type Pages = ReturnType<typeof createPages>;
