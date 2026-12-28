import type { CellStep } from './cell-steps';
import type { Column } from './types';

export interface CellPlace {
	row: string;
	column: string;
	/** It was opened by a press, so what it offers is shown at once. */
	pressed?: boolean;
}

interface Table<T> {
	rows: () => T[];
	/** The columns in view. */
	columns: () => Column<T>[];
	/** All editors are fields all the time. */
	open: () => boolean;
}

/** Which cell of a table is a field right now, and which one comes after it. */
export class CellEditing<T extends { id: string }> {
	at = $state.raw<CellPlace>();
	readonly #table: Table<T>;

	constructor(table: Table<T>) {
		this.#table = table;
	}

	/** The cell is drawn as a field while it is not in use too. */
	readonly isOpen = (column: Column<T>) =>
		!!column.edit && (!!column.edit.open || this.#table.open());

	/** Turns a cell into a field: the given one, or the first of the row that can be. */
	start(row: T, column?: string, pressed = false) {
		const place = this.#places([row]).find((one) => !column || one.column === column);
		if (place) this.at = { ...place, pressed };
		return !!place;
	}

	/** Goes to the first cell of the row that is always open. */
	enter(row: T) {
		const open = this.#table
			.columns()
			.find((column) => this.isOpen(column) && column.edit?.value(row) !== undefined);
		return !!open && this.start(row, open.id);
	}

	after(step: CellStep): CellPlace | undefined {
		const { at } = this;
		if (!at || step === 'row') return;
		const all = this.#places(this.#table.rows());
		const places = step === 'below' ? all.filter(({ column }) => column === at.column) : all;
		const now = places.findIndex(({ row, column }) => row === at.row && column === at.column);
		return now < 0 ? undefined : places[now + (step === 'previous' ? -1 : 1)];
	}

	#places(rows: T[]): CellPlace[] {
		const columns = this.#table.columns().filter((column) => column.edit);
		return rows.flatMap((row) =>
			columns
				.filter((column) => column.edit?.value(row) !== undefined)
				.map((column) => ({ row: row.id, column: column.id }))
		);
	}
}
