import { gatherRows, groupRows } from './group-rows';
import { foldedGroups, saveFoldedGroups } from './list-prefs';
import type { Sort } from './sort-rows';
import type { Column, RowBlock, RowGrouping } from './types';

/** The groups of a list, by a column the person chose or as the list itself wants them, and which of
 *  them this person has folded. */
export class ListGroups<T> {
	readonly #key: string;
	readonly #by: Column<T> | RowGrouping<T>;
	#folded = $state.raw<string[]>([]);

	constructor(base: string, by: Column<T> | RowGrouping<T>) {
		this.#key = `${base}:${'by' in by ? '' : by.id}`;
		this.#by = by;
		this.#folded = foldedGroups(this.#key);
	}

	of(rows: T[], sorts: Sort[], whole: boolean): RowBlock<T>[] {
		const by = this.#by;
		const own = 'by' in by;
		return (own ? gatherRows(rows, by.by) : groupRows(rows, by, sorts)).map(({ id, rows }) =>
			id === null
				? { id, rows }
				: {
						id,
						rows,
						name: (own && by.name?.(rows[0])) || id || '-',
						open: !this.#folded.includes(id),
						count: whole ? rows.length : undefined
					}
		);
	}

	toggle(id: string): void {
		const others = this.#folded.filter((one) => one !== id);
		this.#folded = others.length < this.#folded.length ? others : [...others, id];
		saveFoldedGroups(this.#key, this.#folded);
	}
}
