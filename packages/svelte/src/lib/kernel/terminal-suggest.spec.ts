import { describe, expect, it } from 'vitest';
import { EntityRegistry, defineEntity } from './entities';
import { applySuggestion, lex, suggest, type SuggestContext } from './terminal-suggest';

const registry = new EntityRegistry();
registry.register(
	defineEntity({
		name: 'sales.customer',
		label: 'customer',
		weight: 'light',
		licence: 's',
		fields: { name: { type: 'text', identity: true }, city: { type: 'text' } }
	})
);
registry.register(
	defineEntity({
		name: 'sales.order',
		label: 'order',
		weight: 'heavy',
		licence: 's',
		fields: {
			number: { type: 'text', identity: true },
			customer: { type: 'ref', to: 'sales.customer' },
			status: { type: 'enum', values: ['draft', 'open'] },
			total: { type: 'money' },
			due: { type: 'date' }
		}
	})
);

const ctx: SuggestContext = {
	registry,
	commands: [{ id: 'sales.order.cancel', detail: 'cancel orders', entity: 'sales.order' }],
	t: (k) => `<${k}>`,
	hint: (w) => `hint:${w}`
};
const labels = (line: string) => suggest(line, ctx).map((s) => s.label);

describe('terminal suggestions', () => {
	it('starts with the two verbs, and offers ready "* from entity" after select', () => {
		expect(labels('')).toEqual(['select', 'do']);
		expect(labels('se')).toEqual(['select']);
		expect(labels('select ')).toEqual(['* from sales.customer', '* from sales.order']);
	});

	it('offers entities after from, matching by a segment ("ord")', () => {
		expect(labels('select * from ')).toEqual(['sales.customer', 'sales.order']);
		expect(labels('select * from ord')).toEqual(['sales.order']);
	});

	it('offers clauses after the entity', () => {
		expect(labels('select * from sales.order ')).toEqual([
			'where',
			'order by',
			'limit',
			'and',
			'or'
		]);
		expect(labels('select * from sales.order wh')).toEqual(['where']);
	});

	it('offers the fields of the entity, and follows a ref with a dot', () => {
		expect(labels('select * from sales.order where ')).toContain('status');
		expect(labels('select * from sales.order where cust')).toEqual(['customer']);
		expect(labels('select * from sales.order where customer.')).toEqual([
			'customer.name',
			'customer.city'
		]);
	});

	it('offers operators by type, then the values of an enum', () => {
		expect(labels('select * from sales.order where total ')).toContain('>=');
		expect(labels('select * from sales.order where status ')).not.toContain('<');
		expect(labels('select * from sales.order where status = ')).toEqual(['draft', 'open']);
		expect(suggest('select * from sales.order where status = ', ctx)[0]).toMatchObject({
			insert: "'draft'",
			detail: '<sales_order_status_draft>'
		});
		expect(labels('select * from sales.order where due = ')).toEqual(['today']);
	});

	it('offers and/or/order/limit after a finished condition', () => {
		expect(labels("select * from sales.order where status = 'open' ")).toContain('order by');
		expect(labels("select * from sales.order where status = 'open' ord")).toEqual(['order by']);
	});

	it('offers order fields and direction, then limit sizes', () => {
		expect(labels('select * from sales.order order by ')).toContain('total');
		expect(labels('select * from sales.order order by total ')).toEqual(
			expect.arrayContaining(['asc', 'desc', 'limit'])
		);
		expect(labels('select * from sales.order limit ')).toEqual(['10', '50', '100', '500']);
	});

	it('offers commands, then where and --apply for do', () => {
		expect(labels('do ')).toEqual(['sales.order.cancel']);
		expect(labels('do sales.order.cancel ')).toEqual(['where', '--apply']);
		expect(labels('do sales.order.cancel where st')).toEqual(['status']);
	});

	it('says nothing inside an open text, and for an unknown phase', () => {
		expect(labels("select * from sales.order where number = 'ab")).toEqual([]);
		expect(labels('select * from sales.order limit 5 ')).toEqual([]);
	});

	it('applies a suggestion: replaces the word, adds a space, keeps refs open', () => {
		const s = suggest('select * from ord', ctx)[0];
		expect(applySuggestion('select * from ord', s)).toBe('select * from sales.order ');
		const ref = suggest('select * from sales.order where cust', ctx)[0];
		expect(applySuggestion('select * from sales.order where cust', ref)).toBe(
			'select * from sales.order where customer.'
		);
		const after = suggest('select * from sales.order where status ', ctx)[0];
		expect(applySuggestion('select * from sales.order where status ', after)).toBe(
			'select * from sales.order where status = '
		);
	});

	it('lexes a half-typed line without failing', () => {
		expect(lex("a = 'x y' --ap").map((t) => t.kind)).toEqual(['word', 'sym', 'str', 'flag']);
	});
});
