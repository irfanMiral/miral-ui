<script lang="ts">
	import FilePlusIcon from '@lucide/svelte/icons/file-plus';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import { PanelTree, getWorkbench } from '../lib';
	import { folders } from './folders.svelte';

	const workbench = getWorkbench();
	const open = $derived(workbench.tabs.active?.url);
</script>

<PanelTree
	label="Documents"
	items={folders.items}
	bind:expanded={folders.expanded}
	bind:renaming={folders.renaming}
	active={open?.startsWith('/folder/') ? open.slice('/folder/'.length) : undefined}
	onmove={(move) => folders.move(move)}
	onrename={(id, name) => folders.rename(id, name)}
	actions={(item) => [
		...(item.children
			? [{ id: 'add', label: 'New page', icon: FilePlusIcon, run: () => folders.add(item.id) }]
			: []),
		{ id: 'rename', label: 'Rename', icon: PencilIcon, run: () => (folders.renaming = item.id) },
		{ id: 'remove', label: 'Delete', menuOnly: true, run: () => folders.remove(item.id) }
	]}
/>
