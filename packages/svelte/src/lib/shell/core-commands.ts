import { Trash2Icon } from '@lucide/svelte';
import type { Workbench } from '../kernel/workbench.svelte';
import { registerEditCommands, type EditLabels } from './core-edit-commands';

/** The words of the built-in commands, so every app passes its own translations. */
export interface CoreLabels extends EditLabels {
	tabs: string;
	view: string;
	newTab: string;
	closeTab: string;
	reopenTab: string;
	nextTab: string;
	previousTab: string;
	pinTab: string;
	palette: string;
	commandPalette: string;
	toggleSidebar: string;
	togglePanel: string;
	terminal: string;
	notifications: string;
	notificationsEmpty: string;
	problems: string;
	problemsEmpty: string;
	output: string;
	outputEmpty: string;
	notificationsClear: string;
	open: string;
	openToSide: string;
	openInBackground: string;
	copyLink: string;
	splitRight: string;
	splitDown: string;
	moveGroup: string;
	focusGroup: string;
	joinGroups: string;
	/** Titles of the menus the kernel owns. */
	menuGo: string;
	menuView: string;
	menuFile: string;
	menuEdit: string;
	menuRun: string;
	menuTerminal: string;
	menuHelp: string;
}

/**
 * The commands every app has: tab handling, the palette and the sidebar. Shortcuts use Alt for
 * tabs because browsers keep Ctrl+W, Ctrl+T and Ctrl+1..9 for their own tabs.
 */
export function registerCoreCommands(workbench: Workbench, t: CoreLabels): () => void {
	const { tabs, host } = workbench;
	const off: (() => void)[] = [registerEditCommands(workbench, t)];
	const add = (c: Parameters<Workbench['command']>[0]) => off.push(workbench.command(c));
	off.push(
		workbench.menus.define({ id: 'file', label: t.menuFile, order: 10 }),
		workbench.menus.define({ id: 'edit', label: t.menuEdit, order: 15 }),
		workbench.menus.define({ id: 'view', label: t.menuView, order: 20 }),
		workbench.menus.define({ id: 'go', label: t.menuGo, order: 30 }),
		workbench.menus.define({ id: 'run', label: t.menuRun, order: 40 }),
		workbench.menus.define({ id: 'terminal', label: t.menuTerminal, order: 50 }),
		workbench.menus.define({ id: 'help', label: t.menuHelp, order: 60 })
	);

	add({
		id: 'tabs.new',
		title: t.newTab,
		category: t.tabs,
		keybinding: 'alt+t',
		menu: 'file',
		group: 'tabs',
		run: () => host.palette('pages')
	});
	add({
		id: 'tabs.close',
		title: t.closeTab,
		category: t.tabs,
		keybinding: 'alt+w',
		menu: 'file',
		group: 'tabs',
		when: 'editor.open',
		run: () => tabs.active && workbench.close(tabs.active.id)
	});
	add({
		id: 'tabs.reopen',
		title: t.reopenTab,
		category: t.tabs,
		keybinding: 'alt+shift+t',
		menu: 'file',
		group: 'tabs',
		when: 'editor.canReopen',
		run: () => {
			tabs.reopen();
			if (tabs.active) host.navigate(tabs.active.url);
		}
	});
	const step = (by: number) => () => {
		const id = tabs.neighbour(by);
		if (id) workbench.show(id);
	};
	add({
		id: 'tabs.next',
		title: t.nextTab,
		category: t.tabs,
		keybinding: 'alt+pagedown',
		menu: 'go',
		group: 'tabs',
		when: 'editor.count > 1',
		run: step(1)
	});
	add({
		id: 'tabs.previous',
		title: t.previousTab,
		category: t.tabs,
		keybinding: 'alt+pageup',
		menu: 'go',
		group: 'tabs',
		when: 'editor.count > 1',
		run: step(-1)
	});
	add({
		id: 'tabs.pin',
		title: t.pinTab,
		category: t.tabs,
		menu: 'view',
		group: 'tabs',
		when: 'editor.open',
		run: () => tabs.active && tabs.pin(tabs.active.id, !tabs.active.pinned)
	});
	// What every right click on a thing with an address offers; modules add their own next to it.
	const hrefOf = (target: unknown) => (target as { href?: string }).href ?? '';
	add({
		id: 'context.open',
		title: t.open,
		menu: 'context',
		group: 'open',
		when: 'target.href',
		run: (target) => workbench.open(hrefOf(target))
	});
	add({
		id: 'context.openToSide',
		title: t.openToSide,
		menu: 'context',
		group: 'open',
		when: 'target.href',
		run: (target) => workbench.openToSide(hrefOf(target))
	});
	add({
		id: 'context.openInBackground',
		title: t.openInBackground,
		menu: 'context',
		group: 'open',
		when: 'target.href',
		run: (target) => workbench.openInBackground(hrefOf(target))
	});
	add({
		id: 'context.copyLink',
		title: t.copyLink,
		menu: 'context',
		group: 'copy',
		when: 'target.href',
		run: (target) => navigator.clipboard?.writeText(location.origin + hrefOf(target))
	});
	const moved = () => tabs.active && host.navigate(tabs.active.url);
	add({
		id: 'editor.splitRight',
		title: t.splitRight,
		category: t.tabs,
		keybinding: 'mod+\\',
		menu: 'view',
		group: 'groups',
		when: 'editor.count > 1',
		run: () => (tabs.active && tabs.splitOff(tabs.active.id, 'row'), moved())
	});
	add({
		id: 'editor.splitDown',
		title: t.splitDown,
		category: t.tabs,
		menu: 'view',
		group: 'groups',
		when: 'editor.count > 1',
		run: () => (tabs.active && tabs.splitOff(tabs.active.id, 'column'), moved())
	});
	add({
		id: 'editor.moveGroup',
		title: t.moveGroup,
		category: t.tabs,
		keybinding: 'alt+shift+g',
		menu: 'view',
		group: 'groups',
		when: 'editor.split',
		run: () => {
			if (tabs.active) tabs.moveToGroup(tabs.active.id, tabs.active.group === 0 ? 1 : 0);
			moved();
		}
	});
	add({
		id: 'editor.focusOther',
		title: t.focusGroup,
		category: t.tabs,
		keybinding: 'alt+g',
		menu: 'view',
		group: 'groups',
		when: 'editor.split',
		run: () => {
			const other = tabs.shownIn(tabs.active?.group === 0 ? 1 : 0);
			if (other) workbench.show(other.id);
		}
	});
	add({
		id: 'editor.join',
		title: t.joinGroups,
		category: t.tabs,
		menu: 'view',
		group: 'groups',
		when: 'editor.split',
		run: () => (tabs.unsplit(), moved())
	});
	// Alt+1..8 jump to that tab, Alt+9 to the last one, like a browser.
	for (let n = 1; n <= 9; n++) {
		add({
			id: `tabs.goto.${n}`,
			title: `${t.tabs} ${n}`,
			category: t.tabs,
			keybinding: `alt+${n}`,
			when: 'editor.open',
			run: () => {
				const target = n === 9 ? tabs.tabs.at(-1) : tabs.tabs[n - 1];
				if (target) workbench.show(target.id);
			}
		});
	}
	add({
		id: 'view.palette',
		title: t.palette,
		category: t.view,
		keybinding: 'mod+k',
		menu: 'view',
		group: 'palette',
		run: () => host.palette('pages')
	});
	add({
		id: 'view.commands',
		title: t.commandPalette,
		category: t.view,
		keybinding: 'mod+shift+p',
		menu: 'run',
		group: 'run',
		run: () => host.palette('commands')
	});
	const clearing = () => [
		{
			id: 'clear',
			label: t.notificationsClear,
			icon: Trash2Icon,
			run: () => workbench.panel.clearNotices()
		}
	];
	// An app whose modules brought their own Problems or Activity (from the server) keeps those.
	const own = (id: string, panel: Parameters<typeof workbench.panels.register>[0]) => {
		if (!workbench.panels.get(id)) off.push(workbench.panels.register(panel));
	};
	own('problems', {
		id: 'problems',
		title: t.problems,
		order: 0,
		component: () => import('./NotificationsPanel.svelte'),
		props: { empty: t.problemsEmpty, only: 'error' },
		count: () => workbench.panel.notices.filter((n) => n.kind === 'error').length,
		filter: true,
		actions: clearing
	});
	own('output', {
		id: 'output',
		title: t.output,
		order: 1,
		component: () => import('./NotificationsPanel.svelte'),
		props: { empty: t.outputEmpty, except: 'error' },
		filter: true,
		actions: clearing
	});
	off.push(
		workbench.panels.register({
			id: 'notifications',
			title: t.notifications,
			order: 2,
			component: () => import('./NotificationsPanel.svelte'),
			props: { empty: t.notificationsEmpty },
			filter: true,
			actions: clearing
		})
	);
	add({
		id: 'view.panel',
		title: t.togglePanel,
		category: t.view,
		keybinding: 'mod+j',
		menu: 'view',
		group: 'layout',
		run: () => workbench.panel.toggle()
	});
	// Only apps whose modules brought a terminal get the command and its key.
	if (workbench.panels.get('terminal')) {
		add({
			id: 'view.terminal',
			title: t.terminal,
			category: t.view,
			keybinding: 'mod+backquote',
			menu: 'terminal',
			group: 'panels',
			run: () => {
				// Pressed again with the terminal in front, it closes the panel, like an editor's terminal.
				if (workbench.panel.open && workbench.panel.current?.id === 'terminal')
					workbench.panel.hide();
				else workbench.panel.show('terminal');
			}
		});
	}
	add({
		id: 'view.notifications',
		title: t.notifications,
		category: t.view,
		menu: 'view',
		group: 'layout',
		run: () => workbench.panel.show('notifications')
	});
	add({
		id: 'view.sidebar',
		title: t.toggleSidebar,
		category: t.view,
		keybinding: 'mod+b',
		menu: 'view',
		group: 'layout',
		run: () => host.toggleSidebar()
	});
	return () => off.forEach((fn) => fn());
}
