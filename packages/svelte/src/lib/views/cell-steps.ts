/** Where the keyboard goes on after a cell: the same cell of the next row, the cell beside it, or the
 *  row itself. */
export type CellStep = 'below' | 'next' | 'previous' | 'row';

/** What a key does in a field of a cell. */
export function stepOf(event: KeyboardEvent): CellStep | 'cancel' | undefined {
	// The Enter that picks a word in an input method is not ours.
	if (event.isComposing) return;
	if (event.key === 'Enter') return 'below';
	if (event.key === 'Escape') return 'cancel';
	if (event.key === 'Tab') return event.shiftKey ? 'previous' : 'next';
}

/** Brings a cell into view that was reached by the keyboard. */
export const showCell = (field: Element | null | undefined) =>
	field?.closest('[role="gridcell"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
