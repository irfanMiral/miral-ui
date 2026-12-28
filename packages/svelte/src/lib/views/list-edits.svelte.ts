import type { LookupOption } from '../controls/lookup-types';
import type { CellEditor } from './types';

interface Edit<T> {
	row: T;
	text: string;
	how: CellEditor<T>;
	option?: LookupOption;
}

interface Ports<T> {
	/** The row as the server last gave it. */
	find: (id: string) => T | undefined;
	replace: (row: T) => void;
	failed: (error: unknown, id: string) => void;
	/** Every edit reached the server or was given up. */
	settled: () => void;
}

/** Edits on their way to the server. The list shows them at once, on top of the rows it was given,
 *  so one that fails is simply taken away again. */
export class ListEdits<T extends { id: string }> {
	#waiting = $state.raw<Edit<T>[]>([]);
	#queue = Promise.resolve();
	readonly #ports: Ports<T>;

	constructor(ports: Ports<T>) {
		this.#ports = ports;
	}

	over(rows: T[]): T[] {
		if (this.#waiting.length === 0) return rows;
		return rows.map((row) =>
			this.#waiting
				.filter((edit) => edit.row.id === row.id)
				.reduce((now, { how, text, option }) => how.change(now, text, option) ?? now, row)
		);
	}

	/** Says no to a text that cannot be kept. */
	add(row: T, how: CellEditor<T>, text: string, option?: LookupOption): boolean {
		if (how.change(row, text, option) === undefined) return false;
		const edit = { row, text, how, option };
		this.#waiting = [...this.#waiting, edit];
		this.#queue = this.#queue.then(() => this.#save(edit));
		return true;
	}

	// One after another, each on the row as the one before left it: its version has to be the newest.
	async #save(edit: Edit<T>) {
		try {
			const now = this.#ports.find(edit.row.id) ?? edit.row;
			const next = edit.how.change(now, edit.text, edit.option);
			if (next) this.#ports.replace((await edit.how.save(next)) ?? next);
		} catch (error) {
			this.#ports.failed(error, edit.row.id);
		}
		this.#waiting = this.#waiting.filter((one) => one !== edit);
		if (this.#waiting.length === 0) this.#ports.settled();
	}
}
