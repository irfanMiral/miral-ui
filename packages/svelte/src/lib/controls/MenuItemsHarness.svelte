<script lang="ts">
	import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/svelte/menu';
	import MenuItems from './MenuItems.svelte';

	const { run }: { run: (id: string) => void } = $props();
</script>

<Menu onAction={(id) => run(String(id))}>
	<MenuTrigger>Open</MenuTrigger>
	<MenuContent>
		<MenuItems
			onaction={run}
			specs={[
				{ id: 'open', label: 'Open it', group: 'a' },
				{ id: 'light', label: 'Light', submenu: 'Theme', checked: true, group: 'b' },
				{ id: 'dark', label: 'Dark', submenu: 'Theme', checked: false, group: 'b' }
			]}
		/>
	</MenuContent>
</Menu>
