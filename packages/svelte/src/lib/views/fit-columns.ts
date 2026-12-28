import type { Column } from './types';

type Sized = Pick<Column<never>, 'header' | 'width' | 'minWidth'>;

/** What a column that shares the room needs to be read, in rem. */
const SHARE = 7;

/** A letter of a column's name, and the space around it. */
const LETTER = 0.45;
const AROUND = 1.5;

/** Which columns go first. */
const turn = ({ secondary, keep }: Pick<Column<never>, 'secondary' | 'keep'>) =>
	keep ? 2 : secondary ? 0 : 1;

/** The room a column needs to show its words, in rem. */
function need({ header, width, minWidth }: Sized): number {
	const sizes = [width, minWidth].flatMap(
		(size) => size?.match(/[\d.]+(?=rem)/g)?.map(Number) ?? []
	);
	return Math.max(header.length * LETTER + AROUND, ...(sizes.length ? sizes : [SHARE]));
}

/** The columns the room has space for, in their order. What gives way first is `secondary`, then (on a
 *  phone, `plain`) the last ones; the first column and those marked `keep` (amounts, dates, states)
 *  stay, unless they are `secondary` too: those go last. The rest is on the row's own page: half a column, or one to scroll to, helps nobody. On a
 *  wide screen a table without `secondary` columns left scrolls instead. */
export function fitColumns<
	C extends Sized &
		Pick<Column<never>, 'secondary' | 'keep'> & { short?: { width: string; cell: unknown } }
>(columns: C[], room: number, plain = true): C[] {
	const total = (list: C[]) => list.reduce((sum, column) => sum + need(column), 0);
	// Shorter cells give back room without losing a column.
	if (total(columns) > room)
		columns = columns.map((column) =>
			column.short
				? {
						...column,
						width: column.short.width,
						minWidth: column.short.width,
						cell: column.short.cell
					}
				: column
		);
	const leaving = columns
		.map((column, at) => ({ column, at }))
		.filter(({ column, at }) => at > 0 && (column.secondary || (plain && !column.keep)))
		.sort((a, b) => turn(a.column) - turn(b.column) || b.at - a.at);
	const gone = new Set<C>();
	let left = room - total(columns);
	for (const { column } of leaving) {
		if (left >= 0) break;
		gone.add(column);
		left += need(column);
	}
	return columns.filter((column) => !gone.has(column)).map(tight);
}

/** A column of one fixed size (states, dates, amounts) takes what it needs, so the free room goes to
 *  the columns of text, which have a share (`fr`). */
function tight<C extends Sized>(column: C): C {
	const fixed = /^[\d.]+(rem|px)$/.test(column.width ?? '');
	return fixed && column.minWidth ? { ...column, width: column.minWidth } : column;
}
