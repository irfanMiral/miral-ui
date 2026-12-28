import type { Side } from '../utils/tree-moves';

/** A press becomes a drag after this many pixels, so a click with a shaky hand stays a click. */
const SLACK = 5;
/** Resting on a closed branch this long (ms) opens it. */
const OPEN_AFTER = 600;
/** This close (px) to the edge of what scrolls, it scrolls. */
const EDGE = 28;

export interface Over {
	id: string;
	side: Side;
	/** In a tree, how deep the pointer points, from its distance to the start of the row. */
	level: number;
}

interface Options<Target> {
	enabled: () => boolean;
	/** Finds the items in the box, in their order on screen. */
	items: string;
	idOf: (item: HTMLElement) => string;
	/** `x` for items beside each other. */
	axis?: 'x' | 'y';
	/** Takes a finger too. Only for a handle with `touch-action: none`, else it could not scroll. */
	touch?: boolean;
	/** What scrolls when the pointer nears its edge, when it is not around the box. */
	scroller?: () => HTMLElement | undefined;
	/** Whether an item can hold others. */
	holds?: (id: string) => boolean;
	/** What letting go here would do, or nothing when it is not allowed. */
	target: (id: string, over: Over) => Target | undefined;
	/** The pointer rests on a closed item that can hold others. */
	open?: (id: string) => void;
	drop: (target: Target, id: string) => void;
}

/** Drags an item to another place among its kind: rows of a tree or a table, columns. The pointer is
 *  followed on the window, because items come and go under it. */
export class ItemDrag<Target> {
	readonly #options: Options<Target>;
	#box: HTMLElement | undefined;
	#start = { x: 0, y: 0 };
	#pressed = '';
	#resting: ReturnType<typeof setTimeout> | undefined;
	#restingOn = '';
	#frame = 0;

	/** The item that is dragged, or ''. */
	id = $state('');
	/** The item under the pointer, when letting go there does something. */
	over = $state.raw<Over>();
	target = $state.raw<Target>();
	pointer = $state.raw({ x: 0, y: 0 });

	constructor(options: Options<Target>) {
		this.#options = options;
	}

	press(event: PointerEvent, id: string, box: HTMLElement | undefined): void {
		if (event.button !== 0 || !this.#options.enabled()) return;
		if (event.pointerType === 'touch' && !this.#options.touch) return;
		this.#box = box;
		this.#start = { x: event.clientX, y: event.clientY };
		this.#pressed = id;
		window.addEventListener('pointermove', this.#move);
		window.addEventListener('pointerup', this.#up);
		window.addEventListener('pointercancel', this.stop);
		window.addEventListener('blur', this.stop);
		window.addEventListener('keydown', this.#keys, true);
	}

	readonly stop = (): void => {
		window.removeEventListener('pointermove', this.#move);
		window.removeEventListener('pointerup', this.#up);
		window.removeEventListener('pointercancel', this.stop);
		window.removeEventListener('blur', this.stop);
		window.removeEventListener('keydown', this.#keys, true);
		cancelAnimationFrame(this.#frame);
		clearTimeout(this.#resting);
		this.#restingOn = '';
		this.#pressed = '';
		this.id = '';
		this.over = undefined;
		this.target = undefined;
	};

	readonly #move = (event: PointerEvent): void => {
		const { clientX: x, clientY: y } = event;
		if (!this.id) {
			if (Math.hypot(x - this.#start.x, y - this.#start.y) < SLACK) return;
			this.id = this.#pressed;
			this.#frame = requestAnimationFrame(this.#scroll);
		}
		this.pointer = { x, y };
		this.#look();
	};

	readonly #up = (): void => {
		const { target, id } = this;
		if (this.id) {
			// The click that follows would open the row that was dragged.
			const swallow = (event: Event) => {
				event.preventDefault();
				event.stopPropagation();
			};
			window.addEventListener('click', swallow, { capture: true, once: true });
			setTimeout(() => window.removeEventListener('click', swallow, true));
		}
		this.stop();
		if (target !== undefined) this.#options.drop(target, id);
	};

	readonly #keys = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape' || !this.id) return;
		event.preventDefault();
		event.stopPropagation();
		this.stop();
	};

	/** Finds the item under the pointer. Past the last one counts as after it. */
	#look(): void {
		const { x, y } = this.pointer;
		const area = this.#box?.getBoundingClientRect();
		const { axis, items, idOf, holds } = this.#options;
		const rows = [...(this.#box?.querySelectorAll<HTMLElement>(items) ?? [])];
		const rtl = !!this.#box && getComputedStyle(this.#box).direction === 'rtl';
		/** How much of the item lies before the pointer: 0 at its start, 1 at its end. */
		const passedOf = (one: HTMLElement) => {
			const { top, height, left, right, width } = one.getBoundingClientRect();
			if (axis === 'x') return (rtl ? right - x : x - left) / width;
			return (y - top) / height;
		};
		const row = rows.find((one) => passedOf(one) < 1) ?? rows.at(-1);
		const outside = axis !== 'x' && area && (x < area.left || x > area.right);
		if (!area || !row || outside) return this.#point(undefined);
		const id = idOf(row);
		const share = passedOf(row);
		const edge = holds?.(id) ? 0.25 : 0.5;
		const side = share < edge ? 'before' : share >= 1 - edge ? 'after' : 'into';
		// One guide per level above the row. The pointer is as deep as the guides it has passed.
		const passed = [...row.querySelectorAll('[data-guide]')].filter((guide) => {
			const box = guide.getBoundingClientRect();
			const middle = box.left + box.width / 2;
			return rtl ? x < middle : x > middle;
		});
		this.#point({ id, side, level: passed.length + 1 });
	}

	#point(over: Over | undefined): void {
		const target = over && this.#options.target(this.id, over);
		this.over = target === undefined ? undefined : over;
		this.target = target;
		const rest = over?.side === 'into' ? over.id : '';
		if (rest === this.#restingOn) return;
		clearTimeout(this.#resting);
		this.#restingOn = rest;
		if (rest && rest !== this.id)
			this.#resting = setTimeout(() => {
				this.#options.open?.(rest);
			}, OPEN_AFTER);
	}

	readonly #scroll = (): void => {
		let box = this.#options.scroller?.() ?? this.#box ?? null;
		while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
		if (box) {
			const { top, bottom, left, right } = box.getBoundingClientRect();
			const sideways = this.#options.axis === 'x';
			const at = sideways ? this.pointer.x : this.pointer.y;
			const [from, to] = sideways ? [left, right] : [top, bottom];
			const by = at < from + EDGE ? -6 : at > to - EDGE ? 6 : 0;
			const before = box.scrollTop + box.scrollLeft;
			if (by) box.scrollBy(sideways ? by : 0, sideways ? 0 : by);
			if (box.scrollTop + box.scrollLeft !== before) this.#look();
		}
		this.#frame = requestAnimationFrame(this.#scroll);
	};
}
