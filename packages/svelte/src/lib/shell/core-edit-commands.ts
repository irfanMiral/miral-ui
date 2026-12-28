import type { Workbench } from '../kernel/workbench.svelte';

/** The words of the file, edit and view commands that act on the page itself. */
export interface EditLabels {
	save: string;
	saveAll: string;
	print: string;
	discard: string;
	undo: string;
	redo: string;
	cut: string;
	copy: string;
	paste: string;
	selectAll: string;
	find: string;
	back: string;
	forward: string;
	goToPage: string;
	recent: string;
	zoomIn: string;
	zoomOut: string;
	zoomReset: string;
	fullScreen: string;
	shortcuts: string;
	layout: string;
	problems: string;
	output: string;
	file: string;
	edit: string;
	go: string;
	view: string;
	menuHelp: string;
}

const editable = (node: EventTarget | null): node is HTMLInputElement | HTMLTextAreaElement =>
	node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement;

/**
 * File, Edit, Go, Terminal and Help: commands of the page that the menu bar lists. Edit acts on the
 * field the person was in, because the menu takes the focus while it is open.
 */
export function registerEditCommands(workbench: Workbench, t: EditLabels): () => void {
	const { tabs, host, forms } = workbench;
	const off: (() => void)[] = [];
	const add = (c: Parameters<Workbench['command']>[0]) => off.push(workbench.command(c));

	let field: HTMLElement | undefined;
	const remember = (event: FocusEvent) => {
		const target = event.target as HTMLElement;
		if (editable(target) || target.isContentEditable) field = target;
	};
	// The server draws the page too: it has no document, and nobody to focus a field.
	if (typeof document !== 'undefined') {
		document.addEventListener('focusin', remember);
		off.push(() => document.removeEventListener('focusin', remember));
	}
	const inField = (act: () => unknown) => () => {
		if (field?.isConnected) field.focus();
		act();
	};

	const dirtyTabs = () =>
		tabs.tabs.filter((tab) => forms.of(tab.id)?.dirty && !forms.of(tab.id)?.saving);
	const saveTabs = async (ids: string[]) => {
		for (const id of ids) {
			const failed = await forms.of(id)?.save();
			if (failed) workbench.panel.notify('error', failed);
		}
	};
	add({
		id: 'file.save',
		title: t.save,
		category: t.file,
		keybinding: 'mod+s',
		menu: 'file',
		group: 'save',
		run: () => {
			const id = tabs.active?.id;
			if (id && dirtyTabs().some((tab) => tab.id === id)) return saveTabs([id]);
		}
	});
	add({
		id: 'file.saveAll',
		title: t.saveAll,
		category: t.file,
		keybinding: 'mod+alt+s',
		menu: 'file',
		group: 'save',
		when: 'editor.anyDirty',
		run: () => saveTabs(dirtyTabs().map((tab) => tab.id))
	});
	add({
		id: 'file.print',
		title: t.print,
		category: t.file,
		keybinding: 'mod+p',
		menu: 'file',
		group: 'print',
		when: 'editor.printable',
		// The sheet of the open tab is alone on paper by the style of PrintSheet.
		run: () => window.print()
	});
	add({
		id: 'file.discard',
		title: t.discard,
		category: t.file,
		menu: 'file',
		group: 'save',
		when: 'editor.dirty',
		run: () => tabs.active && forms.of(tabs.active.id)?.cancel()
	});

	const exec = (command: string) => inField(() => document.execCommand(command));
	add({
		id: 'edit.undo',
		title: t.undo,
		category: t.edit,
		menu: 'edit',
		group: 'history',
		run: exec('undo')
	});
	add({
		id: 'edit.redo',
		title: t.redo,
		category: t.edit,
		menu: 'edit',
		group: 'history',
		run: exec('redo')
	});
	add({
		id: 'edit.cut',
		title: t.cut,
		category: t.edit,
		menu: 'edit',
		group: 'clipboard',
		run: exec('cut')
	});
	add({
		id: 'edit.copy',
		title: t.copy,
		category: t.edit,
		menu: 'edit',
		group: 'clipboard',
		run: exec('copy')
	});
	add({
		id: 'edit.paste',
		title: t.paste,
		category: t.edit,
		menu: 'edit',
		group: 'clipboard',
		run: inField(() => {
			void navigator.clipboard
				?.readText()
				.then((text) => document.execCommand('insertText', false, text));
		})
	});
	add({
		id: 'edit.selectAll',
		title: t.selectAll,
		category: t.edit,
		menu: 'edit',
		group: 'select',
		run: exec('selectAll')
	});
	// The palette opens in the open page's own search when it has one.
	add({
		id: 'edit.find',
		title: t.find,
		category: t.edit,
		keybinding: 'mod+shift+f',
		menu: 'edit',
		group: 'select',
		run: () => host.palette('pages')
	});

	add({
		id: 'go.page',
		title: t.goToPage,
		category: t.go,
		menu: 'go',
		group: 'page',
		run: () => host.palette('pages')
	});
	add({
		id: 'go.recent',
		title: t.recent,
		category: t.go,
		menu: 'go',
		group: 'page',
		run: () => host.palette('start')
	});
	add({
		id: 'go.back',
		title: t.back,
		category: t.go,
		keybinding: 'alt+arrowleft',
		menu: 'go',
		group: 'history',
		run: () => history.back()
	});
	add({
		id: 'go.forward',
		title: t.forward,
		category: t.go,
		keybinding: 'alt+arrowright',
		menu: 'go',
		group: 'history',
		run: () => history.forward()
	});

	let zoom = 1;
	const zoomBy = (to: number) => () => {
		zoom = Math.min(2, Math.max(0.5, to || 1));
		document.documentElement.style.zoom = zoom === 1 ? '' : String(zoom);
	};
	add({
		id: 'view.zoomIn',
		title: t.zoomIn,
		category: t.view,
		keybinding: 'mod+=',
		menu: 'view',
		group: 'zoom',
		run: () => zoomBy(zoom + 0.1)()
	});
	add({
		id: 'view.zoomOut',
		title: t.zoomOut,
		category: t.view,
		keybinding: 'mod+-',
		menu: 'view',
		group: 'zoom',
		run: () => zoomBy(zoom - 0.1)()
	});
	add({
		id: 'view.zoomReset',
		title: t.zoomReset,
		category: t.view,
		keybinding: 'mod+0',
		menu: 'view',
		group: 'zoom',
		run: () => zoomBy(1)()
	});
	add({
		id: 'view.fullScreen',
		title: t.fullScreen,
		category: t.view,
		keybinding: 'f11',
		menu: 'view',
		group: 'zoom',
		run: () =>
			void (document.fullscreenElement
				? document.exitFullscreen()
				: document.documentElement.requestFullscreen())
	});
	add({
		id: 'view.layout',
		title: t.layout,
		category: t.view,
		menu: 'view',
		group: 'layout',
		run: () => host.palette('layout')
	});

	add({
		id: 'terminal.problems',
		title: t.problems,
		category: t.view,
		menu: 'terminal',
		group: 'panels',
		run: () => workbench.panel.show('problems')
	});
	add({
		id: 'terminal.activity',
		title: t.output,
		category: t.view,
		menu: 'terminal',
		group: 'panels',
		run: () => workbench.panel.show('output')
	});
	add({
		id: 'help.shortcuts',
		title: t.shortcuts,
		category: t.menuHelp,
		menu: 'help',
		group: 'help',
		run: () => host.palette('commands')
	});
	return () => off.forEach((fn) => fn());
}
