import { arrange, moveColumn, neighbour, PLAIN, togglePin } from './column-layout';
import type { ColumnLayout } from './column-layout';
import {
	columnLayout,
	hiddenColumns,
	saveColumnLayout,
	saveHiddenColumns,
	saveTurnedOnColumns,
	turnedOnColumns
} from './list-prefs';
import type { Column, ColumnTools, ListLabels } from './types';

type Words = NonNullable<NonNullable<ListLabels['columns']>['arrange']>;

/** Which columns of a list are shown and in which order, as this person chose it. */
export class ListColumns<T> {
	readonly #base: string;
	readonly #columns: () => Column<T>[];
	readonly #words: () => Words | undefined;
	#hidden = $state.raw<string[]>([]);
	#on = $state.raw<string[]>([]);
	#layout = $state.raw<ColumnLayout>(PLAIN);

	constructor(base: string, columns: () => Column<T>[], words: () => Words | undefined) {
		this.#base = base;
		this.#columns = columns;
		this.#words = words;
		this.#hidden = hiddenColumns(base);
		this.#on = turnedOnColumns(base);
		this.#layout = columnLayout(base);
	}

	/** Every column, hidden ones too, in the person's order. */
	readonly all = $derived.by(() =>
		this.#words() ? arrange(this.#columns(), this.#layout) : this.#columns()
	);
	readonly shown = $derived.by(() => this.all.filter(({ id }) => !this.isHidden(id)));
	/** How many of the shown ones are pinned. They come first. */
	readonly pinned = $derived.by(() =>
		this.#words() ? this.shown.filter(({ id }) => this.isPinned(id)).length : 0
	);
	readonly changed = $derived.by(
		() =>
			this.#hidden.length > 0 ||
			this.#on.length > 0 ||
			this.#layout.order.length > 0 ||
			this.#layout.pinned.length > 0
	);

	get words(): Words | undefined {
		return this.#words();
	}

	isPinned(id: string): boolean {
		return this.#layout.pinned.includes(id);
	}
	isHidden(id: string): boolean {
		const off = this.#columns().find((column) => column.id === id)?.off;
		return off ? !this.#on.includes(id) : this.#hidden.includes(id);
	}
	/** The list's first column names the row, so it cannot be hidden. */
	mayHide(id: string): boolean {
		return this.#columns()[0]?.id !== id;
	}

	toggle(id: string): void {
		if (this.#columns().find((column) => column.id === id)?.off) {
			this.#turn(this.isHidden(id) ? [...this.#on, id] : this.#on.filter((one) => one !== id));
			return;
		}
		const others = this.#hidden.filter((one) => one !== id);
		this.#hide(this.isHidden(id) ? others : [...others, id]);
	}
	togglePin(id: string): void {
		this.#arrange(togglePin(this.#layout, id));
	}
	reset(): void {
		this.#hide([]);
		this.#turn([]);
		this.#arrange(PLAIN);
	}

	/** Moves the column past its neighbour on that side. Nothing to call when it has none. */
	step(id: string, side: 'before' | 'after', among: Column<T>[] = this.shown) {
		const next = neighbour(among, this.#layout, id, side);
		return next === undefined ? undefined : () => this.#move(id, next, side);
	}

	/** For the header of the table. */
	readonly tools = $derived.by((): ColumnTools | undefined => {
		const words = this.#words();
		if (!words) return undefined;
		return {
			move: (id, over, side) => this.#move(id, over, side),
			actions: (id) => {
				const earlier = this.step(id, 'before');
				const later = this.step(id, 'after');
				return [
					{
						id: 'pin',
						label: this.isPinned(id) ? words.unpin : words.pin,
						run: () => this.togglePin(id)
					},
					...(earlier ? [{ id: 'earlier', label: words.earlier, run: earlier }] : []),
					...(later ? [{ id: 'later', label: words.later, run: later }] : []),
					...(this.mayHide(id)
						? [{ id: 'hide', label: words.hide, run: () => this.toggle(id) }]
						: [])
				];
			}
		};
	});

	#move(id: string, over: string, side: 'before' | 'after'): void {
		this.#arrange(moveColumn(this.#columns(), this.#layout, id, over, side));
	}
	#arrange(layout: ColumnLayout): void {
		this.#layout = layout;
		saveColumnLayout(this.#base, layout);
	}
	#turn(on: string[]): void {
		this.#on = on;
		saveTurnedOnColumns(this.#base, on);
	}
	#hide(hidden: string[]): void {
		this.#hidden = hidden;
		saveHiddenColumns(this.#base, hidden);
	}
}
