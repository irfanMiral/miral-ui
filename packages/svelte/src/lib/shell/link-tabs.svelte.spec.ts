import { describe, expect, it } from 'vitest';
import { linkTarget } from './link-tabs';

const target = (html: string) => {
	const box = document.createElement('div');
	box.innerHTML = html;
	return box.querySelector('span') ?? box.firstElementChild;
};
const click = (html: string, extra: Partial<MouseEvent> = {}) =>
	linkTarget(
		{
			type: 'click',
			button: 0,
			ctrlKey: false,
			metaKey: false,
			shiftKey: false,
			altKey: false,
			target: target(html),
			...extra
		},
		'/orders'
	);

describe('linkTarget', () => {
	it('opens another page in a tab named after the link', () => {
		expect(click('<a href="/products"><span>Products</span></a>')).toEqual({
			href: '/products',
			text: 'Products',
			background: false
		});
	});

	it('leaves paging and filters of the same page to the router', () => {
		expect(click('<a href="/orders?page=2">2</a>')).toBeUndefined();
	});

	it('opens a background tab on Ctrl, Cmd and middle click', () => {
		const link = '<a href="/orders?page=2">2</a>';
		expect(click(link, { ctrlKey: true })?.background).toBe(true);
		expect(click(link, { metaKey: true })?.background).toBe(true);
		expect(click(link, { type: 'auxclick', button: 1 })?.background).toBe(true);
	});

	it.each([
		'<a href="https://example.com">out</a>',
		'<a href="//example.com">out</a>',
		'<a href="/file.csv" download>file</a>',
		'<a href="/logout" data-sveltekit-reload>out</a>',
		'<a href="/print" target="_blank">print</a>',
		'<button>no link</button>'
	])('leaves %s to the browser', (html) => {
		expect(click(html)).toBeUndefined();
	});
});
