import { describe, expect, it } from 'vitest';
import { EntityRegistry, defineEntity } from './entities';
import { UsqlError, parse, plan, run, type Select } from './usql';

const registry = new EntityRegistry();
registry.register(
	defineEntity({
		name: 'sales.customer',
		label: 'c',
		weight: 'light',
		licence: 'sales',
		fields: { name: { type: 'text', identity: true, list: true }, city: { type: 'text' } }
	})
);
registry.register(
	defineEntity({
		name: 'sales.order',
		label: 'o',
		weight: 'heavy',
		licence: 'sales',
		fields: {
			number: { type: 'text', identity: true, list: true },
			customer: { type: 'ref', to: 'sales.customer' },
			status: { type: 'enum', values: ['draft', 'open'], list: true },
			total: { type: 'money', list: true },
			due: { type: 'date' }
		}
	})
);

const sel = (q: string) => parse(q) as Select;
const rows = [
	{
		number: 'A',
		status: 'open',
		total: 300,
		due: '2026-12-01',
		customer: { name: 'Ayşe', city: 'Izmir' }
	},
	{
		number: 'B',
		status: 'open',
		total: 900,
		due: '2027-01-01',
		customer: { name: 'Can', city: 'Bursa' }
	},
	{
		number: 'C',
		status: 'draft',
		total: 500,
		due: '2026-12-01',
		customer: { name: 'Ece', city: 'Izmir' }
	}
];

describe('usql parse', () => {
	it('reads select with where, order and limit', () => {
		expect(
			sel(
				"select number, total from sales.order where status = 'open' and total > 100 order by total desc limit 5"
			)
		).toMatchObject({
			columns: ['number', 'total'],
			entity: 'sales.order',
			order: [{ field: 'total', desc: true }],
			limit: 5
		});
	});

	it('reads do with --apply', () => {
		expect(parse("do finance.invoice.send where status = 'open' --apply")).toMatchObject({
			kind: 'do',
			command: 'finance.invoice.send',
			apply: true
		});
		expect(parse('do finance.invoice.send')).toMatchObject({ apply: false });
	});

	it('gives a position for a mistake', () => {
		expect(() => parse('select from x')).toThrow(UsqlError);
		expect(() => parse("select a from x where b = 'open")).toThrow(/not closed/);
		expect(() => parse('drop table x')).toThrow(/select or do/);
		try {
			parse('select a from x limit 0');
		} catch (e) {
			expect((e as UsqlError).at).toBe(22);
		}
	});

	it('keeps a quote inside text, and never reads a semicolon', () => {
		const s = sel("select a from sales.order where number = 'it''s'");
		expect(s.where).toMatchObject({ value: "it's" });
		expect(() => parse('select a from x; drop table y')).toThrow(UsqlError);
	});
});

describe('usql plan and run', () => {
	it('rejects unknown entities and fields, and non-reference paths', () => {
		expect(() => plan(registry, sel('select a from nope.x'))).toThrow(/unknown entity/);
		expect(() => plan(registry, sel('select zzz from sales.order'))).toThrow(/no field/);
		expect(() => plan(registry, sel('select total.x from sales.order'))).toThrow(/not a reference/);
		expect(() =>
			plan(registry, sel("select number from sales.order where customer.zip = 'x'"))
		).toThrow(/no field/);
	});

	it('caps the limit and defaults to the listed columns', () => {
		const p = plan(registry, sel('select * from sales.order limit 100000'));
		expect(p.limit).toBe(500);
		expect(p.columns).toEqual(['number', 'status', 'total']);
		expect(plan(registry, sel('select number from sales.order')).limit).toBe(50);
	});

	it('filters, follows refs, orders and limits', () => {
		const p = plan(
			registry,
			sel(
				"select number, customer.name from sales.order where customer.city = 'Izmir' order by total desc"
			)
		);
		expect(run(p, rows)).toEqual([
			{ number: 'C', 'customer.name': 'Ece' },
			{ number: 'A', 'customer.name': 'Ayşe' }
		]);
	});

	it('supports or, not, in, like, null and today', () => {
		const q = (w: string) =>
			run(plan(registry, sel(`select number from sales.order where ${w}`)), rows, '2026-12-01').map(
				(r) => r.number
			);
		expect(q("status = 'draft' or total >= 900")).toEqual(['B', 'C']);
		expect(q("not status = 'open'")).toEqual(['C']);
		expect(q("number in ('A', 'C')")).toEqual(['A', 'C']);
		expect(q("customer.name like 'A%'")).toEqual(['A']);
		expect(q('due = today')).toEqual(['A', 'C']);
		expect(q('due is null')).toEqual([]);
	});
});
