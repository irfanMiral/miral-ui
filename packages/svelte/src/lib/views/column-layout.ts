/** How a person arranged the columns of a list. */
export interface ColumnLayout {
	/** Ids in the person's order. */
	order: string[];
	/** Ids that stay in view at the start while the rest scrolls sideways. */
	pinned: string[];
}

interface WithId {
	id: string;
}

export const PLAIN: ColumnLayout = { order: [], pinned: [] };

/** The columns in the person's order, pinned ones first. One that is newer than the saved order
 *  stands after the column the list itself puts before it. */
export function arrange<T extends WithId>(columns: T[], { order, pinned }: ColumnLayout): T[] {
	const ids = order.filter((id) => columns.some((column) => column.id === id));
	columns.forEach(({ id }, at) => {
		if (ids.includes(id)) return;
		ids.splice(at === 0 ? 0 : ids.indexOf(columns[at - 1].id) + 1, 0, id);
	});
	const all = ids.map((id) => columns.find((column) => column.id === id)!);
	return [
		...all.filter(({ id }) => pinned.includes(id)),
		...all.filter(({ id }) => !pinned.includes(id))
	];
}

/** Puts a column beside another one. It is then pinned if that one is. */
export function moveColumn(
	columns: WithId[],
	layout: ColumnLayout,
	id: string,
	over: string,
	side: 'before' | 'after'
): ColumnLayout {
	if (id === over) return layout;
	const order = arrange(columns, layout)
		.map((column) => column.id)
		.filter((one) => one !== id);
	order.splice(order.indexOf(over) + (side === 'after' ? 1 : 0), 0, id);
	const others = layout.pinned.filter((one) => one !== id);
	return { order, pinned: layout.pinned.includes(over) ? [...others, id] : others };
}

/** The column's neighbour on that side among those shown, unless only one of the two is pinned. */
export function neighbour(
	shown: WithId[],
	{ pinned }: ColumnLayout,
	id: string,
	side: 'before' | 'after'
): string | undefined {
	const at = shown.findIndex((column) => column.id === id);
	const next = shown[at + (side === 'after' ? 1 : -1)]?.id;
	return next !== undefined && pinned.includes(next) === pinned.includes(id) ? next : undefined;
}

export const togglePin = (layout: ColumnLayout, id: string): ColumnLayout => ({
	...layout,
	pinned: layout.pinned.includes(id)
		? layout.pinned.filter((one) => one !== id)
		: [...layout.pinned, id]
});
