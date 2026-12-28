<script lang="ts">
	import { PinIcon, PlusIcon, XIcon } from '@lucide/svelte';
	import {
		Drawer,
		DrawerBackdrop,
		DrawerContent,
		DrawerDescription,
		DrawerTitle
	} from '@ui-sdk/svelte/drawer';
	import type { TabManager } from '../kernel/tab-manager.svelte';
	import type { TabLabels } from './types';

	interface Props {
		manager: TabManager;
		labels: TabLabels;
		open: boolean;
		go: (url: string) => void;
		onnew: () => void;
		onempty?: () => void;
	}

	let { manager, labels, open = $bindable(false), go, onnew, onempty }: Props = $props();

	function show(id: string) {
		manager.activate(id);
		if (manager.active) go(manager.active.url);
		open = false;
	}

	async function close(id: string) {
		const wasActive = manager.active?.id === id;
		await manager.close(id);
		if (wasActive && manager.active) go(manager.active.url);
		else onempty?.();
	}
</script>

<!-- The phone version of the tab strip: a sheet listing every open page, like a browser's switcher. -->
<Drawer bind:open side="bottom">
	<DrawerBackdrop class="bg-foreground/40" />
	<DrawerContent class="max-h-[80dvh] p-0">
		<div class="flex items-center gap-2 border-b border-border px-4 py-3">
			<DrawerTitle class="flex-1 text-md font-semibold">{labels.tabs}</DrawerTitle>
			<button
				type="button"
				class="flex h-8 items-center gap-1 rounded-md border-0 bg-transparent px-2 text-sm"
				onclick={() => {
					open = false;
					onnew();
				}}
			>
				<PlusIcon class="size-4" aria-hidden="true" />
				{labels.newTab}
			</button>
		</div>
		<DrawerDescription class="sr-only">{labels.allTabs}</DrawerDescription>
		<ul class="min-h-0 flex-1 overflow-y-auto p-2">
			{#each manager.tabs as tab (tab.id)}
				<li class="flex items-center">
					<button
						type="button"
						aria-current={manager.active?.id === tab.id ? 'true' : undefined}
						class={[
							'flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border-0 px-3 text-start text-md',
							manager.active?.id === tab.id ? 'bg-selected font-medium' : 'bg-transparent'
						]}
						onclick={() => show(tab.id)}
					>
						{#if tab.pinned}<PinIcon class="size-3.5 shrink-0" aria-hidden="true" />{/if}
						<span class="truncate">{tab.title || labels.untitled}</span>
						{#if manager.dirty.has(tab.id)}
							<span class="ms-auto shrink-0 text-xs text-muted-foreground">{labels.unsaved}</span>
						{/if}
					</button>
					{#if !tab.pinned}
						<button
							type="button"
							aria-label={labels.close}
							class="flex size-11 items-center justify-center border-0 bg-transparent p-0"
							onclick={() => close(tab.id)}
						>
							<XIcon class="size-4" aria-hidden="true" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	</DrawerContent>
</Drawer>
