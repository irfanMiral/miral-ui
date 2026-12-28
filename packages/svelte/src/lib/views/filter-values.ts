import type { ListFilter } from './types';

/** The choices in the value of a `many` filter. */
export const manyOf = (value: string | undefined): string[] => (value ? value.split(',') : []);

const END = /^(-?\d+(\.\d+)?|\d{4}-\d{2}-\d{2})?$/;

/** The ends of a `dates` or `numbers` filter; both are part of the range, and either can be open.
 *  An address can be typed by hand, so what is no range counts as not filtered. */
export function rangeOf(value: string | undefined): { from?: string; to?: string } {
	const ends = value?.split('..') ?? [];
	if (ends.length !== 2 || !ends.every((end) => END.test(end))) return {};
	const [from, to] = ends;
	return { ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

/** A range as it stands in the address, '' when both ends are open. */
export const rangeValue = (from = '', to = ''): string => (from || to ? `${from}..${to}` : '');

/** Whether a row's own value passes a filter, for lists that are filtered in the browser. */
export function passes(value: string, own: string): boolean {
	if (!value || value === own) return true;
	const { from, to } = rangeOf(value);
	if (!from && !to) return manyOf(value).includes(own);
	if (own === '') return false;
	const order = (a: string, b: string) => {
		const [x, y] = [Number(a), Number(b)];
		return Number.isNaN(x) || Number.isNaN(y) ? (a < b ? -1 : Number(a > b)) : x - y;
	};
	return (!from || order(own, from) >= 0) && (!to || order(own, to) <= 0);
}

/** What a filter is set to, in words, or '' when it is not set. */
export function filterText(
	filter: ListFilter,
	value: string,
	day: (day: string) => string = (text) => text,
	/** The words for what a `lookup` is set to, or nothing until they are known. */
	name?: string
): string {
	if (!value) return '';
	if (filter.kind === 'yes') return filter.label;
	if (filter.kind === 'dates' || filter.kind === 'numbers') {
		const { from, to } = rangeOf(value);
		const word = (end: string) => (filter.kind === 'dates' ? day(end) : end);
		if (from && to)
			return `${filter.label}: ${from === to ? word(from) : `${word(from)} – ${word(to)}`}`;
		if (from) return `${filter.label} ≥ ${word(from)}`;
		return to ? `${filter.label} ≤ ${word(to)}` : '';
	}
	if (filter.kind === 'lookup') return `${filter.label}: ${name ?? '…'}`;
	const names = manyOf(value).map(
		(one) => filter.items.find((item) => item.value === one)?.label ?? one
	);
	return `${filter.label}: ${names.join(', ')}`;
}

/** Whether a filter stands in the panel instead of the toolbar. A phone's toolbar has no room. */
export const inPanel = (filter: ListFilter, phone = false): boolean =>
	phone || !!filter.more || (filter.kind !== undefined && filter.kind !== 'choice');
