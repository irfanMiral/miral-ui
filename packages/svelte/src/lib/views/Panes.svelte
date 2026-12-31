<!-- A card whose parts are tabs. Every part stays in the page, so a field in a closed tab keeps its
     value and is still checked on Save. -->
<script lang="ts">
	import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/svelte/tabs';
	import type { Snippet } from 'svelte';

	interface Props {
		panes: { id: string; label: string }[];
		/** What stands in the tab with this id. */
		panel: Snippet<[id: string]>;
	}
	const { panes, panel }: Props = $props();

	let chosen = $state('');
	const current = $derived(
		panes.some((pane) => pane.id === chosen) ? chosen : (panes[0]?.id ?? '')
	);
</script>

<div class="miral-card miral-panes">
	<Tabs value={current} onValueChange={(value: string | null) => (chosen = value ?? '')}>
		<TabsList class="miral-recordtabs miral-panetabs">
			{#each panes as pane (pane.id)}
				<TabsTab value={pane.id}>{pane.label}</TabsTab>
			{/each}
		</TabsList>
		{#each panes as pane (pane.id)}
			<TabsPanel value={pane.id} keepMounted class="miral-panebody">
				<!-- The browser cannot point at a wrong field in a closed tab, so it opens first. -->
				<div class="flex min-w-0 flex-col gap-4" oninvalidcapture={() => (chosen = pane.id)}>
					{@render panel(pane.id)}
				</div>
			</TabsPanel>
		{/each}
	</Tabs>
</div>
