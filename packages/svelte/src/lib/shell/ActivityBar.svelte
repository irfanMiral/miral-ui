<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Workbench } from '../kernel/workbench.svelte';
	import type { Pages } from './pages.svelte';
	import Rail from './Rail.svelte';
	import type { ShellLabels, ShellModule } from './types';

	interface Props {
		workbench: Workbench;
		modules: ShellModule[];
		pages: Pages;
		labels: ShellLabels;
		account: Snippet;
	}
	const { workbench, modules, pages, labels, account }: Props = $props();

	const items = $derived(modules.map(({ id, label, icon }) => ({ id, label, icon })));
	/** The module in view folds its menu away; any other one shows its own. */
	function press(id: string) {
		const again = id === pages.current?.id;
		pages.pick(id);
		workbench.host.toggleSidebar(again ? undefined : true);
	}
</script>

<Rail
	{items}
	active={pages.current?.id}
	onselect={press}
	label={labels.modules}
	more={labels.moreModules}
>
	{#snippet bottom()}
		{@render account()}
	{/snippet}
</Rail>
