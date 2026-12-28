<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Tabs as Root, TabsList, TabsPanel, TabsTab } from '@ui-sdk/svelte/tabs';

	interface Tab {
		value: string;
		label: string;
		disabled?: boolean;
	}

	interface Props {
		tabs: Tab[];
		value?: string;
		class?: string;
		'aria-label': string;
		/** Rendered inside the panel of the selected tab. */
		panel: Snippet<[Tab]>;
	}

	let {
		tabs,
		value = $bindable(tabs[0]?.value ?? ''),
		class: className,
		'aria-label': ariaLabel,
		panel
	}: Props = $props();
</script>

<Root bind:value class={className}>
	<TabsList aria-label={ariaLabel}>
		{#each tabs as tab (tab.value)}
			<TabsTab value={tab.value} disabled={tab.disabled}>{tab.label}</TabsTab>
		{/each}
	</TabsList>
	{#each tabs as tab (tab.value)}
		<TabsPanel value={tab.value}>{@render panel(tab)}</TabsPanel>
	{/each}
</Root>
