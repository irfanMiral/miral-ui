import { describe, expect, it } from 'vitest';
import { CommandRegistry } from './commands';
import { ContextKeys } from './context';
import { MenuRegistry } from './menus';

function setup() {
	const context = new ContextKeys();
	const commands = new CommandRegistry(context);
	const menus = new MenuRegistry(commands, context);
	const add = (id: string, when?: string) =>
		commands.register({ id, title: id.toUpperCase(), when, run: () => {} });
	return { context, commands, menus, add };
}

describe('MenuRegistry', () => {
	it('lists only menus that have entries, in order', () => {
		const { menus, add } = setup();
		menus.define({ id: 'window', label: 'Window', order: 20 });
		menus.define({ id: 'view', label: 'View', order: 10 });
		menus.define({ id: 'empty', label: 'Empty', order: 1 });
		add('a');
		add('b');
		menus.place('window', 'a');
		menus.place('view', 'b');
		expect(menus.menus().map((m) => m.id)).toEqual(['view', 'window']);
	});

	it('groups entries and keeps placement order inside a group', () => {
		const { menus, add } = setup();
		menus.define({ id: 'm', label: 'M' });
		for (const id of ['a', 'b', 'c']) add(id);
		menus.place('m', 'a', 'one');
		menus.place('m', 'b', 'two');
		menus.place('m', 'c', 'one');
		expect(menus.entries('m').map((e) => `${e.group}:${e.command}`)).toEqual([
			'one:a',
			'one:c',
			'two:b'
		]);
	});

	it('marks entries disabled while their command does not apply', () => {
		const { context, menus, add } = setup();
		menus.define({ id: 'm', label: 'M' });
		add('close', 'editor.open');
		menus.place('m', 'close');
		expect(menus.entries('m')[0].enabled).toBe(false);
		context.set('editor.open', true);
		expect(menus.entries('m')[0].enabled).toBe(true);
	});

	it('skips commands that were unregistered and can remove placements', () => {
		const { menus, add } = setup();
		menus.define({ id: 'm', label: 'M' });
		add('a');
		const off = menus.place('m', 'a');
		menus.place('m', 'ghost');
		expect(menus.entries('m').map((e) => e.command)).toEqual(['a']);
		off();
		expect(menus.entries('m')).toEqual([]);
	});

	it('refuses to define a menu twice', () => {
		const { menus } = setup();
		menus.define({ id: 'm', label: 'M' });
		expect(() => menus.define({ id: 'm', label: 'Again' })).toThrow(/already/);
	});
});
