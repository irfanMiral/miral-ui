import { canHover, watchPointer } from '../storage/pointer.svelte';

/**
 * Which row of a table has its tools drawn: the one under the pointer and the one with the keyboard.
 *
 * Buttons that are only made invisible cost as much to build as visible ones, and in a hundred rows
 * they are most of the work. So the other rows do not have them at all. Under a finger, which cannot
 * point, every row has them.
 */
export class RowTools {
	readonly #indexOf: (target: Element) => number;
	#over = $state(-1);
	#within = $state(-1);

	constructor(indexOf: (target: Element) => number) {
		this.#indexOf = indexOf;
		watchPointer();
	}

	shows(index: number): boolean {
		return !canHover() || index === this.#over || index === this.#within;
	}

	/** For the box around the rows. */
	readonly events = {
		onpointerover: (event: PointerEvent) => {
			this.#over = this.#indexOf(event.target as Element);
		},
		onpointerleave: () => {
			this.#over = -1;
		},
		onfocusin: (event: FocusEvent) => {
			const target = event.target as Element;
			this.#within = target.matches(':focus-visible') ? this.#indexOf(target) : -1;
		},
		// Moving on to a tool of the same row must not take that tool away before it has the focus.
		onfocusout: (event: FocusEvent) => {
			const next = event.relatedTarget as Node | null;
			if (!next || !(event.currentTarget as Node).contains(next)) this.#within = -1;
		}
	};
}
