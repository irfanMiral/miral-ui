<script lang="ts">
	import MenuItems from '../controls/MenuItems.svelte';
	import { runAction, specsOf } from './run-action';
	import type { MenuAction } from './types';

	const { actions }: { actions: MenuAction[] } = $props();
</script>

<!-- The entries of the account and the manage menu: things to run, and settings with a submenu. -->
<MenuItems specs={specsOf(actions)} onaction={runAction(actions)} />
