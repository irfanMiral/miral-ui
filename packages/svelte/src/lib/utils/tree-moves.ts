/** The shape a move needs to know. */
export interface Branch<T> {
	id: string;
	/** Left out for something that can hold nothing. An empty list is an empty folder. */
	children?: T[];
}

export interface TreeMove {
	id: string;
	/** The item it goes into, or null for the top level. */
	parent: string | null;
	/** Its place among the children there, counted without the moved item itself. */
	index: number;
}

/** One line on screen: where an item is. */
export interface Place<T extends Branch<T>> {
	item: T;
	parent: string | null;
	/** 1 at the top level. */
	level: number;
	/** Its place among its siblings, and those siblings. */
	at: number;
	siblings: T[];
}

export function placesOf<T extends Branch<T>>(items: T[]): Map<string, Place<T>> {
	const places = new Map<string, Place<T>>();
	const walk = (siblings: T[], parent: string | null, level: number) => {
		siblings.forEach((item, at) => {
			places.set(item.id, { item, parent, level, at, siblings });
			if (item.children) walk(item.children, item.id, level + 1);
		});
	};
	walk(items, null, 1);
	return places;
}

const isInside = <T extends Branch<T>>(
	places: Map<string, Place<T>>,
	id: string,
	holder: string
) => {
	for (let at: string | null = id; at !== null; at = places.get(at)?.parent ?? null)
		if (at === holder) return true;
	return false;
};

/** A move that changes something and does not put an item into itself. */
export function isPossible<T extends Branch<T>>(places: Map<string, Place<T>>, move: TreeMove) {
	const place = places.get(move.id);
	if (!place) return false;
	if (move.parent === null) return place.parent !== null || place.at !== move.index;
	if (!places.get(move.parent)?.item.children) return false;
	if (isInside(places, move.parent, move.id)) return false;
	return place.parent !== move.parent || place.at !== move.index;
}

/** The items after a move. What the move does not touch stays the same object. */
export function applyMove<T extends Branch<T>>(items: T[], { id, parent, index }: TreeMove): T[] {
	const moved = placesOf(items).get(id)?.item;
	if (!moved) return items;
	const change = (siblings: T[], holder: string | null): T[] => {
		const next = siblings
			.filter((item) => item.id !== id)
			.map((item) => {
				if (!item.children) return item;
				const children = change(item.children, item.id);
				return children === item.children ? item : { ...item, children };
			});
		if (holder === parent) next.splice(index, 0, moved);
		const same =
			next.length === siblings.length &&
			next.every((item, position) => item === siblings[position]);
		return same ? siblings : next;
	};
	return change(items, null);
}

export type Side = 'before' | 'after' | 'into';

/** Where an item lands when it is let go on a side of another one. `level` is the depth the pointer
 *  points at: below the last item of a branch, further left means out of that branch. */
export function moveTo<T extends Branch<T>>(
	places: Map<string, Place<T>>,
	id: string,
	over: string,
	side: Side,
	{ open = false, level = Infinity }: { open?: boolean; level?: number } = {}
): TreeMove | undefined {
	let place = places.get(over);
	if (!place) return undefined;
	const count = (siblings: T[], end: number) =>
		siblings.slice(0, end).filter((item) => item.id !== id).length;
	const { children } = place.item;
	if (side === 'into') return { id, parent: over, index: count(children ?? [], Infinity) };
	if (side === 'before')
		return { id, parent: place.parent, index: count(place.siblings, place.at) };
	// The line under an open branch is the top of what it holds.
	if (open && children?.length) return { id, parent: over, index: 0 };
	while (place.level > level && place.parent !== null && place.at === place.siblings.length - 1) {
		const holder = places.get(place.parent);
		if (!holder) break;
		place = holder;
	}
	return { id, parent: place.parent, index: count(place.siblings, place.at + 1) };
}

export type Direction = 'up' | 'down' | 'in' | 'out';

/** The same with the keyboard: past a neighbour, into the one above, or out of its branch. */
export function step<T extends Branch<T>>(
	places: Map<string, Place<T>>,
	id: string,
	direction: Direction
): TreeMove | undefined {
	const place = places.get(id);
	if (!place) return undefined;
	const { parent, at, siblings } = place;
	if (direction === 'up') return at > 0 ? { id, parent, index: at - 1 } : undefined;
	if (direction === 'down')
		return at < siblings.length - 1 ? { id, parent, index: at + 1 } : undefined;
	if (direction === 'in') {
		const above = siblings[at - 1];
		return above?.children ? { id, parent: above.id, index: above.children.length } : undefined;
	}
	const holder = parent === null ? undefined : places.get(parent);
	return holder && { id, parent: holder.parent, index: holder.at + 1 };
}
