import { csvCell } from '../kernel/entities';

/**
 * The grid as CSV, as the person sees it: the header row, then one line per row, with the cells'
 * text. The tick column and any cell with no text (an icon, a button) come out empty or not at all.
 */
export function gridToCsv(grid: Element): string {
	const lines: string[] = [];
	for (const row of grid.querySelectorAll('[role="row"]:not(.miral-group)')) {
		const cells = [...row.querySelectorAll('[role="columnheader"], [role="gridcell"]')];
		const texts = cells
			.filter((cell) => !cell.matches('[data-handle], [data-tools], [data-status]'))
			.filter((cell) => !cell.querySelector('input[type="checkbox"], [role="checkbox"]'))
			.map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' ').trim());
		if (texts.some((t) => t !== '')) lines.push(texts.map(csvCell).join(','));
	}
	return lines.join('\n');
}

/** Hand the text to the browser as a file. A byte order mark lets Excel read Turkish letters. */
export function download(name: string, text: string) {
	const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }));
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	URL.revokeObjectURL(url);
}
