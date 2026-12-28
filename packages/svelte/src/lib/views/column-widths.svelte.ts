import { personalStorage } from '../storage/settings';
import type { Column } from './types';

type Sized = Pick<Column<never>, 'id' | 'width' | 'minWidth'>;

/** The widths people dragged the columns of one table to, kept with their settings. */
export class ColumnWidths {
	readonly #key: string;
	#widths = $state.raw<Record<string, number>>({});
	/** The column whose edge is held, or ''. */
	dragging = $state('');

	constructor(key: string) {
		this.#key = key;
		try {
			this.#widths = JSON.parse(personalStorage.getItem(key) ?? '{}') as Record<string, number>;
		} catch {
			/* nothing saved, private mode, or drawn on the server */
		}
	}

	/** The column's grid track. Its own width is where it starts; it gives way down to its least
	 *  width when the room is short, and only then does the table scroll sideways. */
	track({ id, width = 'minmax(0, 1fr)', minWidth }: Sized): string {
		const own = this.#widths[id];
		if (own) return `${own}px`;
		if (/^[\d.]+(rem|px)$/.test(width)) return `minmax(${minWidth ?? '3.5rem'}, ${width})`;
		return width.replace(/^minmax\(0,/, `minmax(${minWidth ?? '5rem'},`);
	}

	/** Follows the pointer from a press on the handle at a header's edge. */
	start(event: PointerEvent, id: string): void {
		const handle = event.currentTarget as HTMLElement;
		const startX = event.clientX;
		const startW = (handle.parentElement as HTMLElement).getBoundingClientRect().width;
		const dir = getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
		this.dragging = id;
		handle.setPointerCapture(event.pointerId);
		const move = (e: PointerEvent) => {
			const width = Math.max(56, Math.round(startW + dir * (e.clientX - startX)));
			this.#widths = { ...this.#widths, [id]: width };
		};
		const stop = () => {
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', stop);
			handle.removeEventListener('pointercancel', stop);
			this.dragging = '';
			this.#save();
		};
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', stop);
		handle.addEventListener('pointercancel', stop);
	}

	reset(id: string): void {
		const { [id]: _gone, ...rest } = this.#widths;
		this.#widths = rest;
		this.#save();
	}

	#save(): void {
		try {
			personalStorage.setItem(this.#key, JSON.stringify(this.#widths));
		} catch {
			/* private mode */
		}
	}
}
