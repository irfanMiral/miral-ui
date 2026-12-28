import { expect, it } from 'vitest';
import { Workbench } from '../kernel/workbench.svelte';
import { registerCoreCommands, type CoreLabels } from './core-commands';

// Every word is its own name: the test only cares where a command is listed.
const labels = new Proxy({}, { get: (_, key) => String(key) }) as CoreLabels;

it('lists File, Edit, View, Go, Run, Terminal and Help, each made of commands of the register', () => {
	const workbench = new Workbench('core-test', () => {}, false);
	workbench.panels.register({ id: 'terminal', title: 'T', component: async () => ({}) as never });
	registerCoreCommands(workbench, labels);
	const bar = workbench.menus.menus().map((menu) => menu.id);
	expect(bar).toEqual(['file', 'edit', 'view', 'go', 'run', 'terminal', 'help']);
	for (const menu of bar)
		for (const entry of workbench.menus.entries(menu))
			expect(workbench.commands.get(entry.command)).toBeDefined();
	const ids = (menu: string) => workbench.menus.entries(menu).map((entry) => entry.command);
	expect(ids('file')).toContain('file.save');
	expect(ids('go')).toContain('go.back');
	expect(ids('run')).toContain('view.commands');
	expect(ids('terminal')).toContain('terminal.problems');
});
