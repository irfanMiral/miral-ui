import { describe, expect, it } from 'vitest';
import { ViewRegistry, type ViewDefinition } from './views';

const view = (type: string, pattern: string): ViewDefinition => ({
	type,
	pattern,
	title: () => type,
	component: () => Promise.reject(new Error('not loaded in tests'))
});

function registry() {
	const views = new ViewRegistry();
	views.register(view('customer.detail', '/customers/:id'));
	views.register(view('customer.new', '/customers/new'));
	views.register(view('customer.list', '/customers'));
	views.register(view('home', '/'));
	return views;
}

describe('ViewRegistry', () => {
	it('resolves static and parameter patterns', () => {
		const views = registry();
		expect(views.resolve('/')?.definition.type).toBe('home');
		expect(views.resolve('/customers')?.definition.type).toBe('customer.list');
		expect(views.resolve('/customers/abc')).toMatchObject({
			definition: { type: 'customer.detail' },
			params: { id: 'abc' }
		});
	});

	it('prefers a static segment over a parameter, whatever the registration order', () => {
		expect(registry().resolve('/customers/new')?.definition.type).toBe('customer.new');
	});

	it('splits the query string and ignores a hash and trailing slash', () => {
		const resolved = registry().resolve('/customers/?q=acme&page=2#top');
		expect(resolved?.definition.type).toBe('customer.list');
		expect(resolved?.query.get('q')).toBe('acme');
		expect(resolved?.query.get('page')).toBe('2');
	});

	it('decodes parameters and rejects malformed encodings', () => {
		const views = registry();
		expect(views.resolve('/customers/a%2Fb')?.params.id).toBe('a/b');
		expect(views.resolve('/customers/%E0%A4%A')).toBeNull();
	});

	it('returns null for pages nobody registered', () => {
		expect(registry().resolve('/nope')).toBeNull();
		expect(registry().resolve('/customers/a/b')).toBeNull();
	});

	it('builds addresses back from parameters, encoding them', () => {
		const views = registry();
		expect(views.url('customer.detail', { id: 'a/b' })).toBe('/customers/a%2Fb');
		expect(views.url('customer.list', {}, new URLSearchParams({ q: 'x y' }))).toBe(
			'/customers?q=x+y'
		);
		expect(views.url('home')).toBe('/');
		expect(() => views.url('customer.detail')).toThrow(/needs "id"/);
		expect(() => views.url('missing')).toThrow(/unknown view/);
	});

	it('refuses a duplicate type and can unregister', () => {
		const views = registry();
		expect(() => views.register(view('home', '/h'))).toThrow(/already/);
		const off = views.register(view('extra', '/extra'));
		expect(views.resolve('/extra')).not.toBeNull();
		off();
		expect(views.resolve('/extra')).toBeNull();
	});
});
