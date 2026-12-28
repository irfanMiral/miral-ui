import type { NavChild, NavItem, ShellModule } from './types';

const children = (
	list: NavChild[] | undefined,
	has: (part?: string) => boolean
): NavChild[] | undefined =>
	list
		?.filter((child) => has(child.part))
		.map((child) => ({ ...child, children: children(child.children, has) }));

/** The areas as one person sees them: entries and views with a `part` the window does not show are
 *  gone, and so is an area that has no entry left. Without keys it is the same list. */
export function visibleModules(
	modules: ShellModule[],
	has: (part?: string) => boolean
): ShellModule[] {
	const out: ShellModule[] = [];
	for (const module of modules) {
		if (module.panel) {
			out.push(module);
			continue;
		}
		const items = module.items
			.filter((item) => has(item.part))
			.map((item): NavItem => ({ ...item, children: children(item.children, has) }));
		if (items.length > 0) out.push({ ...module, items });
	}
	return out;
}
