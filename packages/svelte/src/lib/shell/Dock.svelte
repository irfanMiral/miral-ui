<script lang="ts">
	import { MaximizeIcon, MinimizeIcon, XIcon } from '@lucide/svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/svelte/tabs';
	import IconButton from '../components/IconButton.svelte';
	import type { Workbench } from '../kernel/workbench.svelte';

	interface Props {
		workbench: Workbench;
		/** Names the panel. */
		label: string;
		closeLabel: string;
		maximiseLabel: string;
		restoreLabel: string;
	}
	const { workbench, label, closeLabel, maximiseLabel, restoreLabel }: Props = $props();
	const dock = $derived(workbench.dock);
	const seen = new SvelteSet<string>();
	$effect.pre(() => {
		if (dock.open && dock.active) seen.add(dock.active.id);
	});
</script>

<!-- An entry starts when it is first looked at: a closed panel asks the server for nothing. From then
     on it stays mounted and only the one in front is shown, so an open ticket, a draft and the scroll
     place are still there when it comes back. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<aside
	aria-label={label}
	class="flex h-full min-h-0 flex-col bg-surface"
	data-dock
	onkeydown={(event) => {
		if (event.key === 'Escape' && dock.wide) dock.toggleWide();
	}}
>
	<Tabs
		value={dock.active?.id}
		onValueChange={(id) => typeof id === 'string' && dock.show(id)}
		class="flex min-h-0 flex-1 flex-col"
	>
		<header class="miral-toolbar flex h-(--miral-bar) shrink-0 items-center gap-1 px-2">
			<TabsList aria-label={label} class="miral-recordtabs min-w-0 flex-1">
				{#each dock.entries as entry (entry.id)}
					<TabsTab value={entry.id}>
						<entry.icon class="size-4 shrink-0" aria-hidden="true" />
						<span class="truncate">{entry.label}</span>
						{#if entry.count}
							<span class="text-2xs text-muted-foreground tabular-nums">{entry.count}</span>
						{/if}
					</TabsTab>
				{/each}
			</TabsList>
			<IconButton
				icon={dock.wide ? MinimizeIcon : MaximizeIcon}
				label={dock.wide ? restoreLabel : maximiseLabel}
				onclick={() => dock.toggleWide()}
			/>
			<IconButton icon={XIcon} label={closeLabel} onclick={() => dock.toggle(false)} />
		</header>
		{#each dock.entries as entry (entry.id)}
			<TabsPanel value={entry.id} keepMounted class="miral-page min-h-0 flex-1 overflow-auto p-0">
				{#if seen.has(entry.id)}<entry.view />{/if}
			</TabsPanel>
		{/each}
	</Tabs>
</aside>
