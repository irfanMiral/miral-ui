import { describe, expect, it } from 'vitest';
import { CommandRegistry } from './commands';
import { anchorOf, targetKeys } from './context-menu';
import { ContextKeys } from './context';
import { MenuRegistry } from './menus';

describe('context menu targets', () => {
	it('turns plain fields into target keys and leaves objects out', () => {
		expect(
			targetKeys({ type: 'customer', id: 'a1', status: 'active', total: 3, row: { x: 1 } })
		).toEqual({
			'target.type': 'customer',
			'target.id': 'a1',
			'target.status': 'active',
			'target.total': 3
		});
	});

	it('uses the pointer, or the row when the menu key opened it', () => {
		expect(anchorOf({ clientX: 40, clientY: 50 } as MouseEvent)).toEqual({ x: 40, y: 50 });
		const row = { getBoundingClientRect: () => ({ left: 10, top: 100, height: 20 }) };
		expect(
			anchorOf({ clientX: 0, clientY: 0, currentTarget: row } as unknown as MouseEvent)
		).toEqual({
			x: 26,
			y: 110
		});
	});

	it('offers a command only for the target kind and state it asks for', () => {
		const context = new ContextKeys();
		const commands = new CommandRegistry(context);
		const menus = new MenuRegistry(commands, context);
		commands.register({
			id: 'customer.suspend',
			title: 'Suspend',
			when: "target.type == 'customer' && target.status == 'active'",
			run: () => {}
		});
		commands.register({ id: 'open', title: 'Open', when: 'target.href', run: () => {} });
		menus.place('context', 'customer.suspend', 'status');
		menus.place('context', 'open', 'open');
		const shown = () =>
			menus
				.entries('context')
				.filter((e) => e.enabled)
				.map((e) => e.command);

		expect(shown()).toEqual([]);
		for (const [k, v] of Object.entries(
			targetKeys({ type: 'customer', status: 'active', href: '/customers/1' })
		)) {
			context.set(k, v);
		}
		expect(shown()).toEqual(['customer.suspend', 'open']);
		context.set('target.status', 'suspended');
		expect(shown()).toEqual(['open']);
	});

	it('answers keys through a resolver, like permissions granted by a wildcard', () => {
		const context = new ContextKeys();
		context.resolver = (name) => (name.startsWith('permission.') ? true : undefined);
		expect(context.matches('permission.sales.customer.write')).toBe(true);
		expect(context.matches('something.else')).toBe(false);
		context.set('permission.x', false);
		expect(context.get('permission.x')).toBe(false);
	});
});
