<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { MessageSquareIcon } from '@lucide/svelte';
	import { Workbench, WorkbenchApp, coreLabels, registerCoreCommands } from '../../lib';
	import DockNotes from '../../showcase/DockNotes.svelte';
	import FolderPanel from '../../showcase/FolderPanel.svelte';
	import { menu, messages, showcase } from '../../showcase/module';
	import type { LayoutData } from './$types';

	const { data, children }: { data: LayoutData; children: Snippet } = $props();

	const workbench = new Workbench('showcase', (url, options) => void goto(url, options));
	workbench.use(showcase);
	registerCoreCommands(workbench, coreLabels(messages));
</script>

{#snippet documents()}<FolderPanel />{/snippet}

<WorkbenchApp
	id="showcase"
	{workbench}
	session={{ user: { display_name: 'Miral UI', email: 'showcase' }, window: data.window }}
	router={{
		url: page.url.pathname + page.url.search,
		goto: (url) => void goto(url),
		afterNavigate
	}}
	modules={menu(documents)}
	dock={[{ id: 'notes', label: 'Notes', icon: MessageSquareIcon, view: DockNotes }]}
	{messages}
	live={() => ({ state: 'live', label: 'Live' })}
>
	{@render children()}
</WorkbenchApp>
