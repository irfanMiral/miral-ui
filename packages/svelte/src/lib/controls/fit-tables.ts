/**
 * Keeps a page in view: when it is higher than its pane, the tables on it give up the difference and
 * scroll their rows, so that the pane itself has nothing to scroll.
 *
 * All tables of a pane share one greatest height, so a short one stays whole. Where that would leave
 * a table fewer than a handful of rows, the page scrolls as usual: two scrollbars in each other are
 * worse than one. The same goes for a phone.
 */
const LEAST = 200;
const PHONE = 640;
const HEIGHT = '--miral-table-height';

const panes = new WeakMap<HTMLElement, { tables: Set<HTMLElement>; sizes: ResizeObserver }>();

function fit(pane: HTMLElement, tables: Iterable<HTMLElement>): void {
	// A pane that is not shown has no size to go by.
	if (!pane.clientHeight) return;
	const all = [...tables];
	const at = all.map((table) => [table.scrollTop, table.scrollLeft]);
	const set = (height: number) => pane.style.setProperty(HEIGHT, `${height}px`);
	const fits = () => pane.scrollHeight <= pane.clientHeight;

	pane.style.removeProperty(HEIGHT);
	if (innerWidth >= PHONE && !fits()) {
		let most = Math.max(...all.map((table) => table.offsetHeight));
		let least = LEAST;
		set(least);
		if (fits()) {
			while (most - least > 1) {
				const height = Math.floor((least + most) / 2);
				set(height);
				if (fits()) least = height;
				else most = height;
			}
			set(least);
		} else pane.style.removeProperty(HEIGHT);
	}
	all.forEach((table, i) => table.scrollTo({ top: at[i][0], left: at[i][1], behavior: 'instant' }));
}

/** For the box around a table. Outside a pane it does nothing. */
export function fitTable(table: HTMLElement): (() => void) | undefined {
	const pane = table.closest<HTMLElement>('.miral-scroll, .miral-page');
	if (!pane) return;
	let known = panes.get(pane);
	if (!known) {
		const tables = new Set<HTMLElement>();
		known = { tables, sizes: new ResizeObserver(() => fit(pane, tables)) };
		known.sizes.observe(pane);
		panes.set(pane, known);
	}
	const { tables, sizes } = known;
	tables.add(table);
	// Its rows, and what stands above and below it.
	const parts = new Set<Element>([table.firstElementChild!, ...pane.children]);
	for (const part of parts) sizes.observe(part);
	return () => {
		tables.delete(table);
		sizes.unobserve(table.firstElementChild ?? table);
		if (tables.size) return;
		sizes.disconnect();
		panes.delete(pane);
		pane.style.removeProperty(HEIGHT);
	};
}
