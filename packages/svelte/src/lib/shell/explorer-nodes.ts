import { plain } from '../utils/hub-search';
import type { TreeNode } from '../controls/tree-types';
import type { NavChild, NavItem, ShellModule } from './types';

/** Folders that were asked for, by id. */
export type KnownChildren = ReadonlyMap<string, NavChild[]>;

/** A folder that is not known yet shows as empty, so the tree draws its fold. */
const childrenOf = (
	{ id, children, load }: Pick<NavChild, 'id' | 'children' | 'load'>,
	known: KnownChildren
) => {
	const list = known.get(id) ?? children ?? (load ? [] : undefined);
	return list;
};

const numberOf = (value: number | (() => number | undefined) | undefined) =>
	typeof value === 'function' ? value() : value;

const childNode =
	(known: KnownChildren) =>
	(child: NavChild): TreeNode => ({
		id: child.id,
		label: child.label,
		href: child.href,
		icon: child.icon,
		badge: numberOf(child.count),
		children: childrenOf(child, known)?.map(childNode(known))
	});

const itemNode = (item: NavItem, known: KnownChildren): TreeNode => ({
	id: item.id,
	label: item.label,
	href: item.href,
	icon: item.icon,
	badge: numberOf(item.badge),
	children: childrenOf(item, known)?.map(childNode(known))
});

/** The folders of an area that are asked for when they open. */
export function loaders(module: ShellModule): Map<string, () => Promise<NavChild[]>> {
	const out = new Map<string, () => Promise<NavChild[]>>();
	const walk = (one: Pick<NavChild, 'id' | 'children' | 'load'>) => {
		if (one.load) out.set(one.id, one.load);
		one.children?.forEach(walk);
	};
	module.items.forEach(walk);
	return out;
}

/** The heading a section stands under: its id says which area it belongs to. */
export const headingId = (module: string, section: string) => `heading:${module}:${section}`;

/** The tree of one area: the daily pages first, then each section under a heading that folds. */
export function areaNodes(module: ShellModule, known: KnownChildren = new Map()): TreeNode[] {
	const nodes: TreeNode[] = [];
	const daily = module.items.filter((item) => !item.section);
	for (const item of [...daily, ...module.items.filter((item) => item.section)]) {
		const heading = item.section && headingId(module.id, item.section);
		const last = nodes.at(-1);
		if (!heading) nodes.push(itemNode(item, known));
		else if (last?.id === heading) last.children?.push(itemNode(item, known));
		else nodes.push({ id: heading, label: item.section!, children: [itemNode(item, known)] });
	}
	return nodes;
}

/** Headings stay closed until used; the pages people open every day stand open. */
export const opensByDefault = (node: TreeNode) => !node.id.startsWith('heading:');

const branches = (nodes: TreeNode[]): TreeNode[] =>
	nodes.flatMap((node) => (node.children ? [node, ...branches(node.children)] : []));

/** What a person folded or opened, as `id=0|1` pairs. */
export function readFolds(raw: string | undefined): Map<string, boolean> {
	const folds = new Map<string, boolean>();
	for (const pair of raw?.split(',') ?? []) {
		const [id, open] = pair.split('=');
		if (id && (open === '0' || open === '1')) folds.set(decodeURIComponent(id), open === '1');
	}
	return folds;
}

export const writeFolds = (folds: Map<string, boolean>) =>
	[...folds].map(([id, open]) => `${encodeURIComponent(id)}=${open ? 1 : 0}`).join(',');

/** The folds with one more entry. */
export const withFold = (folds: Map<string, boolean>, id: string, open: boolean) =>
	new Map(folds).set(id, open);

/** The ids that are open: what the person set, else what the tree does by itself. */
export const openIds = (nodes: TreeNode[], folds: Map<string, boolean>) =>
	branches(nodes)
		.filter((node) => folds.get(node.id) ?? opensByDefault(node))
		.map((node) => node.id);

/** Notes the branches that now differ from what they were. */
export function changedFolds(
	nodes: TreeNode[],
	folds: Map<string, boolean>,
	open: string[]
): Map<string, boolean> {
	const next = new Map(folds);
	for (const node of branches(nodes)) {
		const now = open.includes(node.id);
		if (now !== (folds.get(node.id) ?? opensByDefault(node))) next.set(node.id, now);
	}
	return next;
}

/** How well an address fits the open page: -1 not at all. The page itself and the saved view or folder
 *  that matches its query are both candidates, and the most exact one wins. */
export function fit(href: string, current: string): number {
	const [path, query = ''] = href.split('?');
	const [here, seen = ''] = current.split('?');
	if (!(here === path || (path !== '/' && here.startsWith(`${path}/`)))) return -1;
	const asked = new URLSearchParams(query);
	const has = new URLSearchParams(seen);
	for (const [key, value] of asked) if (has.get(key) !== value) return -1;
	return path.length * 10 + [...asked].length;
}

/** The id of the entry the open page belongs to. */
export function activeId(modules: ShellModule[], current: string): string | undefined {
	let best: { id: string; score: number } | undefined;
	const consider = (id: string, href: string) => {
		const score = fit(href, current);
		if (score >= 0 && (!best || score > best.score)) best = { id, score };
	};
	const walk = (children: NavChild[] | undefined) =>
		children?.forEach((child) => {
			consider(child.id, child.href);
			walk(child.children);
		});
	for (const { items } of modules)
		for (const item of items) {
			consider(item.id, item.href);
			walk(item.children);
		}
	return (best as { id: string } | undefined)?.id;
}

/** The pages and views of every area that a search finds: by the words of the name, the words people
 *  also say for it and the name of the area. Every word typed has to be found. */
export function findEntries(modules: ShellModule[], search: string): TreeNode[] {
	const wanted = plain(search).split(/\s+/).filter(Boolean);
	if (wanted.length === 0) return [];
	const found = modules.flatMap((module) => {
		const hits: TreeNode[] = [];
		const test = (
			id: string,
			label: string,
			href: string,
			words: string[],
			icon?: TreeNode['icon']
		) => {
			const own = plain(`${module.label} ${label} ${words.join(' ')}`);
			if (wanted.every((word) => own.includes(word)))
				hits.push({ id: `found:${id}`, label, href, icon });
		};
		const walk = (children: NavChild[] | undefined, words: string[]) =>
			children?.forEach((child) => {
				test(child.id, child.label, child.href, words, child.icon);
				walk(child.children, words);
			});
		for (const item of module.items) {
			test(item.id, item.label, item.href, item.words ?? [], item.icon);
			walk(item.children, [item.label]);
		}
		return hits.length > 0
			? [{ id: `found:${module.id}`, label: module.label, children: hits } satisfies TreeNode]
			: [];
	});
	return found;
}
