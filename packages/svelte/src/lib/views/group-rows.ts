import { sortRows, type Sort } from './sort-rows';
import type { Column } from './types';

/** The rows by the text `column` gives them. The groups stand in the order of that column, and the
 *  rows of each in the order they came in. */
export function groupRows<T>(
	rows: T[],
	column: Column<T>,
	sorts: Sort[]
): { id: string; rows: T[] }[] {
	const textOf = column.group;
	if (!textOf) return [];
	const by = { ...column, sort: typeof column.sort === 'function' ? column.sort : textOf };
	const dir = sorts.find(({ id }) => id === column.id)?.dir ?? 'asc';
	const names = new Set(sortRows(rows, [by], [{ id: column.id, dir }]).map(textOf));
	return [...names].map((id) => ({ id, rows: rows.filter((row) => textOf(row) === id) }));
}

/** The rows by the id `by` gives them. The groups stand in the order in which their first rows come,
 *  and rows without a group (`null`) where they come among them. */
export function gatherRows<T>(
	rows: T[],
	by: (row: T) => string | null
): { id: string | null; rows: T[] }[] {
	const blocks: { id: string | null; rows: T[] }[] = [];
	const groups = new Map<string, T[]>();
	for (const row of rows) {
		const id = by(row);
		const last = blocks.at(-1);
		const own = id !== null ? groups.get(id) : last?.id === null ? last.rows : undefined;
		if (own) {
			own.push(row);
			continue;
		}
		const block = { id, rows: [row] };
		blocks.push(block);
		if (id !== null) groups.set(id, block.rows);
	}
	return blocks;
}
