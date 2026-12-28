import { describe, expect, it } from 'vitest';
import { gridToCsv } from './export-grid';

function grid(html: string) {
	const el = document.createElement('div');
	el.innerHTML = html;
	return el;
}

describe('gridToCsv', () => {
	it('writes the header and one line per row, skipping the tick column', () => {
		const csv = gridToCsv(
			grid(`
			<div role="row"><div role="columnheader"><input type="checkbox"></div><div role="columnheader">Name</div><div role="columnheader">Total</div></div>
			<div role="row"><div role="gridcell"><input type="checkbox"></div><div role="gridcell"> Ayşe,  Yılmaz </div><div role="gridcell">12.50</div></div>
		`)
		);
		expect(csv).toBe('Name,Total\n"Ayşe, Yılmaz",12.50');
	});

	it('quotes a cell that a spreadsheet would run as a formula', () => {
		const csv = gridToCsv(grid(`<div role="row"><div role="gridcell">=1+1</div></div>`));
		expect(csv).toBe("'=1+1");
	});
});
