import { expect, it } from 'vitest';
import './styles.css';

const controls = `
	<button data-slot="button">Save</button>
	<button data-slot="select-trigger">All</button>
	<input data-slot="input" />
	<div class="miral-datefield"></div>
	<div data-slot="segmented-control"><button data-slot="segmented-control-item">Day</button></div>`;

const heights = (place: string) => {
	const box = document.createElement('div');
	box.className = 'miral-app';
	box.innerHTML = place.replace('*', controls);
	document.body.append(box);
	const found = [...box.querySelectorAll<HTMLElement>('[data-slot], .miral-datefield')]
		.filter((one) => one.dataset.slot !== 'segmented-control-item')
		.map((one) => Math.round(one.getBoundingClientRect().height));
	const icon = document.createElement('button');
	icon.className = 'miral-iconbutton';
	box.append(icon);
	const small = icon.getBoundingClientRect().height;
	box.remove();
	return { found, small };
};

it.each([
	['a tool row', '<div class="miral-toolbar">*</div>'],
	['the head of a card', '<section class="miral-card"><header>*</header></section>'],
	['a message', '<div class="miral-message">*</div>'],
	['the end of a line', '<div class="miral-lineend">*</div>'],
	['a table', '<table class="miral-table"><tbody><tr><td>*</td></tr></tbody></table>']
])('gives every control in %s the height of an icon button', (_, place) => {
	const { found, small } = heights(place);
	expect(found).toEqual(found.map(() => small));
});

it('gives every control in a form one height', () => {
	const { found, small } = heights('<form>*</form>');
	expect(new Set(found).size).toBe(1);
	expect(found[0]).toBeGreaterThan(small);
});

it('gives touch controls and icon buttons the same 44px target', async () => {
	const root = document.documentElement;
	root.dataset.density = 'touch';
	try {
		const { found, small } = heights('<div class="miral-toolbar">*</div>');
		expect(found).toEqual(found.map(() => 44));
		expect(small).toBe(44);
	} finally {
		delete root.dataset.density;
	}
});
