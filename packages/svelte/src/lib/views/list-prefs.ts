// What a person chose for their lists, kept with their settings. Without storage a choice lasts until
// the page closes.

import { personalStorage } from '../storage/settings';
import { PLAIN, type ColumnLayout } from './column-layout';

export const PAGE_SIZES = [20, 40, 60, 100];
const SIZE = 'miral-pagesize';
const columnsKey = (base: string) => `miral-columns:${base}`;

const read = (key: string) => personalStorage.getItem(key);
const write = (key: string, value: string) => personalStorage.setItem(key, value);

/** Rows per page: what the address asks for, else the last choice, else the list's own number. */
export function pageSize(asked: string, fallback: number): number {
	return [Number(asked), Number(read(SIZE))].find((n) => PAGE_SIZES.includes(n)) ?? fallback;
}
export const savePageSize = (size: string) => write(SIZE, size);

const layoutKey = (base: string) => `miral-column-layout:${base}`;

export function columnLayout(base: string): ColumnLayout {
	try {
		const saved = JSON.parse(read(layoutKey(base)) ?? '{}') as Partial<ColumnLayout>;
		return { ...PLAIN, ...saved };
	} catch {
		return PLAIN;
	}
}
export const saveColumnLayout = (base: string, layout: ColumnLayout) =>
	write(layoutKey(base), JSON.stringify(layout));

function words(key: string): string[] {
	try {
		return JSON.parse(read(key) ?? '[]') as string[];
	} catch {
		return [];
	}
}

const foldedKey = (list: string) => `miral-folded:${list}`;
export const foldedGroups = (list: string) => words(foldedKey(list));
export const saveFoldedGroups = (list: string, folded: string[]) =>
	write(foldedKey(list), JSON.stringify(folded));

/** Columns that start off and that the person turned on. */
const onKey = (base: string) => `miral-columns-on:${base}`;
export const turnedOnColumns = (base: string) => words(onKey(base));
export const saveTurnedOnColumns = (base: string, on: string[]) =>
	write(onKey(base), JSON.stringify(on));
export const hiddenColumns = (base: string) => words(columnsKey(base));
export const saveHiddenColumns = (base: string, hidden: string[]) =>
	write(columnsKey(base), JSON.stringify(hidden));
