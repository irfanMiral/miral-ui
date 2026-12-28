import { passes } from './filter-values';
import type { ListPage, ListQuery } from './types';

/** Page number from the query string: a positive integer, 1 when missing or nonsense. */
export function pageNumber(value: string | null): number {
	const n = Number(value);
	return Number.isInteger(n) && n >= 1 ? n : 1;
}

/** The address of a list view with these filters and page; empty filters and page 1 are left out. */
export function listUrl(base: string, filters: Record<string, string>, page = 1): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
	if (page > 1) params.set('page', String(page));
	const query = params.toString();
	return query ? `${base}?${query}` : base;
}

/**
 * Search, filter and page a list the API returns whole (small ones like plans or invoices).
 * `text` is what a row is searched by; `filters` map a filter name to the row's value for it;
 * one that is not named here is left to the API.
 */
export function localPage<T>(
	rows: T[],
	query: ListQuery,
	by: { text: (row: T) => string; filters?: Record<string, (row: T) => string> }
): ListPage<T> {
	const needle = query.search.trim().toLowerCase();
	const kept = rows.filter(
		(row) =>
			(!needle || by.text(row).toLowerCase().includes(needle)) &&
			Object.entries(by.filters ?? {}).every(([name, own]) =>
				passes(query.filters[name] ?? '', own(row))
			)
	);
	const from = (query.page - 1) * query.limit;
	return { items: kept.slice(from, from + query.limit), total: kept.length };
}
