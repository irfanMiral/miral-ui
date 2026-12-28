/** The list with one item at another place, counted without the item itself. */
export function moveItem<T extends { id: string }>(items: T[], id: string, index: number): T[] {
	const item = items.find((one) => one.id === id);
	if (!item) return items;
	const rest = items.filter((one) => one !== item);
	return [...rest.slice(0, index), item, ...rest.slice(index)];
}
