<script lang="ts">
	import { Menu, MenuContent, createMenuController } from '@ui-sdk/svelte/menu';
	import MenuItems from '../controls/MenuItems.svelte';
	import { targetKeys, type ContextTarget } from '../kernel/context-menu';
	import type { MenuEntry } from '../kernel/menus';
	import type { Workbench } from '../kernel/workbench.svelte';

	interface Props {
		workbench: Workbench;
		label: string;
	}

	const { workbench, label }: Props = $props();
	const controller = createMenuController<ContextTarget>();

	let target = $state<ContextTarget>();
	let entries = $state<MenuEntry[]>([]);

	// The layout hands the kernel the way to open this menu, like it does for the palette.
	$effect(() => {
		workbench.host.contextMenu = (next, anchor) => {
			const keys = targetKeys(next);
			for (const [key, value] of Object.entries(keys)) workbench.context.set(key, value);
			// Commands that do not apply to this target are left out, not greyed.
			const shown = workbench.menus.entries('context').filter((entry) => entry.enabled);
			if (shown.length === 0) {
				clear(keys);
				return;
			}
			target = next;
			entries = shown;
			// The chosen command checks its `when` as the menu closes, so the keys go a moment later.
			void controller.open({ payload: next, anchor }).then(() => setTimeout(() => clear(keys), 0));
		};
	});

	function pick(id: string) {
		const picked = target;
		if (picked) void workbench.commands.execute(id, picked);
	}

	function clear(keys: Record<string, unknown>) {
		for (const key of Object.keys(keys)) workbench.context.set(key, undefined);
	}
</script>

<Menu {controller} onAction={(id) => pick(String(id))}>
	<MenuContent aria-label={label}>
		<MenuItems
			specs={entries.map((entry) => ({
				id: entry.command,
				label: entry.title,
				shortcut: workbench.keybindings.shortcutOf(entry.command),
				group: entry.group,
				submenu: entry.submenu
			}))}
			onaction={pick}
		/>
	</MenuContent>
</Menu>
