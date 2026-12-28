<script lang="ts">
	import { Workbench } from '../kernel/workbench.svelte';
	import StatusItems from './StatusItems.svelte';
	import type { ShellLabels } from './types';

	const workbench = new Workbench('status-test', () => {}, false);
	const labels = {
		status: 'Status',
		appName: 'App',
		openTabs: 'Tabs',
		moduleHealth: 'Health'
	} as ShellLabels;
	let now = $state<'live' | 'connecting' | 'paused'>('connecting');
	const words = { live: 'Live', connecting: 'Connecting', paused: 'Paused' };
</script>

<StatusItems {workbench} {labels} userName="Ada" live={() => ({ state: now, label: words[now] })} />
<button type="button" onclick={() => (now = 'live')}>go live</button>
<button type="button" onclick={() => (now = 'paused')}>pause</button>
