import { describe, expect, it } from 'vitest';
import { filtersOf, formFieldsOf } from '../views/entity-fields';
import { EntityRegistry, defineEntity, listFieldsOf, toCsv, type EntityDef } from './entities';

const order = (): EntityDef =>
	defineEntity({
		name: 'sales.order',
		label: 'sales_order',
		weight: 'heavy',
		licence: 'sales',
		fields: {
			number: { type: 'text', identity: true, readonly: true, list: true },
			customer: { type: 'ref', to: 'sales.customer', required: true },
			status: { type: 'enum', values: ['draft', 'open'], list: true, filter: true },
			total: { type: 'money', readonly: true, list: true },
			note: { type: 'text', multiline: 'rich', wide: true, group: 'group_advanced' },
			title: { type: 'text', required: true }
		}
	});

const t = (key: string) => `[${key}]`;

describe('entity registry', () => {
	it('needs exactly one identity, and values for an enum', () => {
		expect(() =>
			defineEntity({ name: 'a.b', label: 'x', weight: 'light', licence: 'l', fields: {} })
		).toThrow(/identity/);
		expect(() =>
			defineEntity({
				name: 'a.b',
				label: 'x',
				weight: 'light',
				licence: 'l',
				fields: { id: { type: 'text', identity: true }, s: { type: 'enum' } }
			})
		).toThrow(/enum/);
	});

	it('refuses a second registration and reports refs to nothing', () => {
		const registry = new EntityRegistry();
		registry.register(order());
		expect(() => registry.register(order())).toThrow(/already/);
		expect(registry.danglingRefs()).toEqual(['sales.order.customer -> sales.customer']);
	});

	it('keeps only the entities the licences switch on', () => {
		const registry = new EntityRegistry();
		registry.register(order());
		expect(registry.licensed(new Set(['sales'])).map((e) => e.name)).toEqual(['sales.order']);
		expect(registry.licensed(new Set(['stock']))).toEqual([]);
	});

	it('derives form fields: no read-only fields or refs, labels by key', () => {
		const fields = formFieldsOf(order(), t);
		expect(fields.map((f) => f.name)).toEqual(['status', 'note', 'title']);
		expect(fields[0]).toMatchObject({
			type: 'select',
			label: '[sales_order_status]',
			items: [
				{ value: 'draft', label: '[sales_order_status_draft]' },
				{ value: 'open', label: '[sales_order_status_open]' }
			]
		});
		expect(fields[1]).toMatchObject({ type: 'richtext', wide: true, group: '[group_advanced]' });
		expect(fields[2]).toMatchObject({ required: true });
	});

	it('lists the identity first, and filters on enums', () => {
		expect(listFieldsOf(order())).toEqual(['number', 'status', 'total']);
		const [filter] = filtersOf(order(), t, 'All');
		expect(filter.name).toBe('status');
		expect(filter.items[0]).toEqual({ value: '', label: 'All' });
	});

	it('exports CSV with quoting, and defuses formulas', () => {
		const csv = toCsv(
			order(),
			[
				{ number: 'A-1', status: 'open', total: '=1+1' },
				{ number: 'B,2', status: 'draft', total: 5 }
			],
			t
		);
		expect(csv.split('\n')).toEqual([
			'[sales_order_number],[sales_order_status],[sales_order_total]',
			"A-1,open,'=1+1",
			'"B,2",draft,5'
		]);
	});
});
