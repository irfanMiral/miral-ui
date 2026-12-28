<script lang="ts">
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/svelte/menu';
	import ActionItems from './ActionItems.svelte';
	import { runAction } from './run-action';
	import type { MenuAction } from './types';

	const { label, actions }: { label: string; actions: MenuAction[] } = $props();
</script>

<!-- The gear at the end of the activity bar: a menu of what concerns the whole app, like VS Code's. -->
<Menu onAction={runAction(actions)}>
	<MenuTrigger aria-label={label} title={label} class="miral-iconbutton size-10! bg-transparent!">
		<SettingsIcon class="size-[22px]!" aria-hidden="true" />
	</MenuTrigger>
	<MenuContent side="right" align="end" class="min-w-64"><ActionItems {actions} /></MenuContent>
</Menu>
