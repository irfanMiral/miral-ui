import { expect, it } from 'vitest';
import './styles.css';

const field = (label: string, hint = '') => `
	<div data-slot="field">
		<label data-slot="field-label">${label}</label>
		<input data-slot="input" />
		${hint && `<div class="miral-fieldnote">${hint}</div>`}
	</div>`;

function show(width: number, fields: string) {
	const box = document.createElement('div');
	box.className = 'miral-app';
	box.innerHTML = `<div class="miral-fieldroom" style="width:${width}px"><div class="miral-fields">${fields}</div></div>`;
	document.body.append(box);
	const tops = (what: string) =>
		[...box.querySelectorAll(what)].map((one) => Math.round(one.getBoundingClientRect().top));
	return { box, tops };
}

it('starts the controls of a line on one height, however long a label or a hint is', () => {
	const { box, tops } = show(
		700,
		field('Name') +
			field('How many minutes an unpaid order of the store waits before it is cancelled') +
			field('Code', 'Shown on every receipt and in every report, so keep it short and clear')
	);
	expect(new Set(tops('input')).size).toBe(1);
	box.remove();
});

it('puts fields under each other where there is no room', () => {
	const { box, tops } = show(260, field('Name') + field('Code'));
	expect(new Set(tops('input')).size).toBe(2);
	expect(box.querySelector('.miral-fields')!.scrollWidth).toBeLessThanOrEqual(260);
	box.remove();
});
