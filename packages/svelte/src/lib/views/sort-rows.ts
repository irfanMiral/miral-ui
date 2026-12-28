import type { Column } from './types';

export interface Sort {
	id: string;
	dir: 'asc' | 'desc';
}

/** `status,-price`, as the address carries it: by status, and by falling price where that is equal. */
export function parseSort(param: string): Sort[] {
	return param
		.split(',')
		.filter(Boolean)
		.map((one) =>
			one.startsWith('-') ? { id: one.slice(1), dir: 'desc' } : { id: one, dir: 'asc' }
		);
}

/** What pressing a header asks for next: up, then down, then without this column. `add` keeps the
 *  other columns the list is sorted by, in their rank. */
export function nextSort(sorts: Sort[], id: string, add = false): string {
	const now = sorts.find((sort) => sort.id === id)?.dir;
	const next = now === undefined ? id : now === 'asc' ? `-${id}` : '';
	if (!add) return next;
	const all = sorts.map((sort) =>
		sort.id === id ? next : sort.dir === 'desc' ? `-${sort.id}` : sort.id
	);
	return (now === undefined ? [...all, next] : all).filter(Boolean).join(',');
}

export function sortRows<T>(rows: T[], columns: Column<T>[], sorts: Sort[]): T[] {
	const orders = sorts.flatMap(({ id, dir }) => {
		const by = columns.find((column) => column.id === id)?.sort;
		return typeof by === 'function' ? [{ by, sign: dir === 'asc' ? 1 : -1 }] : [];
	});
	if (orders.length === 0) return rows;
	return [...rows].sort((a, b) => {
		for (const { by, sign } of orders) {
			const order = compare(by(a), by(b));
			if (order !== 0) return sign * order;
		}
		return 0;
	});
}

const compare = (x: string | number, y: string | number) =>
	typeof x === 'number' && typeof y === 'number'
		? x - y
		: String(x).localeCompare(String(y), undefined, { numeric: true });
