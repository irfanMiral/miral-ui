<script lang="ts">
	import { MessageSquareIcon, PaperclipIcon } from '@lucide/svelte';
	import { untrack } from 'svelte';
	import { Workbench } from '../kernel/workbench.svelte';
	import Dock from './Dock.svelte';
	import DockProbe from './DockProbe.svelte';

	const workbench = new Workbench('dock-test', () => {}, false);
	workbench.dock.set([
		{ id: 'talk', label: 'Talk', icon: MessageSquareIcon, count: 2, view: DockProbe },
		{ id: 'files', label: 'Files', icon: PaperclipIcon, view: DockProbe }
	]);
	const { switchTab, closed }: { switchTab?: boolean; closed?: boolean } = $props();
	workbench.dock.toggle(!untrack(() => closed));
	$effect(() => {
		if (switchTab) workbench.tabs.open('/other', { title: 'Other' });
	});
</script>

<Dock
	{workbench}
	label="Panel"
	closeLabel="Close panel"
	maximiseLabel="Wider"
	restoreLabel="Narrower"
/>
<button type="button" onclick={() => workbench.tabs.open('/b', { title: 'B' })}>Change tab</button>
<button type="button" onclick={() => workbench.dock.toggle(true)}>Open</button>
