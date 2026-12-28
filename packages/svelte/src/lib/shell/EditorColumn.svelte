<script lang="ts">
	import { ChevronDownIcon, ChevronUpIcon, XIcon } from '@lucide/svelte';
	import {
		Resizable,
		ResizableHandle,
		ResizablePanel,
		createResizableController
	} from '@ui-sdk/svelte/resizable';
	import { Input } from '@ui-sdk/svelte/input';
	import { Tabs, TabsList, TabsTab } from '@ui-sdk/svelte/tabs';
	import type { Component, Snippet } from 'svelte';
	import type { Workbench } from '../kernel/workbench.svelte';
	import { getShell } from '../kernel/shell-state.svelte';
	import { windowStorage } from '../storage/window';
	import IconButton from '../components/IconButton.svelte';

	interface Props {
		id: string;
		workbench: Workbench;
		labels: { panels: string; closePanel: string; resizePanel: string; filterPanel: string };
		/** The bottom panel's saved share of the height, in percent. */
		size?: number;
		/** How wide the bottom panel is under the pages. */
		align?: 'left' | 'center' | 'right' | 'justify';
		/** The editor groups. */
		children: Snippet;
	}

	const { id, workbench, labels, size, align = 'justify', children }: Props = $props();
	const shell = getShell();
	const panel = $derived(workbench.panel);
	const current = $derived(panel.current);
	// A phone has no room for a second area.
	const open = $derived(panel.open && !shell?.mobile && !!current);

	// Closed it is saved as 0.
	const share = $derived(size || 30);

	let maxed = $state(false);
	let body = $state<Component<Record<string, unknown>>>();
	$effect(() => {
		const wanted = current;
		body = undefined;
		void wanted?.component().then((module) => {
			if (current === wanted) body = module.default as Component<Record<string, unknown>>;
		});
	});
	$effect(() => workbench.refreshContext());

	// The panel stays mounted and folds to nothing, so opening it flips a size instead of building DOM.
	const controller = createResizableController();
	$effect(() => {
		const wanted = open;
		// The panels register after the first paint, so wait one frame to match the saved layout.
		const frame = requestAnimationFrame(() => {
			if (wanted === controller.isCollapsed('panel')) {
				if (wanted) controller.expand('panel');
				else controller.collapse('panel');
			}
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<Resizable
	{controller}
	orientation="vertical"
	autoSaveId={`${id}-panel`}
	storage={windowStorage}
	class="min-h-0 flex-1 rounded-none border-0 bg-transparent"
>
	<ResizablePanel
		id="editors"
		defaultSize={open ? 100 - share : undefined}
		minSize="25%"
		class="p-0"
	>
		<div class="flex h-full min-h-0 flex-col overflow-hidden bg-surface">
			{@render children()}
		</div>
	</ResizablePanel>
	{#if !shell?.mobile}
		<ResizableHandle aria-label={labels.resizePanel} class={open ? '' : 'hidden'} />
		<ResizablePanel
			id="panel"
			defaultSize={open ? share : '0px'}
			minSize="96px"
			maxSize="70%"
			collapsible
			collapsedSize="0px"
			class="p-0"
			inert={!open}
		>
			{#if current}<section
					aria-label={labels.panels}
					data-align={align}
					class="miral-bottompanel @container flex h-full min-h-0 flex-col overflow-hidden bg-surface"
				>
					<div
						class="flex shrink-0 items-stretch gap-1 border-t border-border bg-muted pe-1 @max-xl:flex-wrap"
					>
						<Tabs
							value={current.id}
							activation="manual"
							onValueChange={(next) => next && panel.show(next)}
							class="h-[calc(var(--miral-space)*8)] min-w-0 flex-1"
						>
							<TabsList
								aria-label={labels.panels}
								class="flex h-full [scrollbar-width:none] overflow-x-auto border-b-0"
							>
								{#each workbench.panels.list() as definition (definition.id)}
									<TabsTab
										value={definition.id}
										class={[
											'h-full shrink-0 rounded-none border-0 px-3 text-(length:--miral-text) hover:text-foreground @max-xl:px-2',
											definition.id === current.id
												? 'bg-surface font-semibold text-foreground'
												: 'bg-transparent text-muted-foreground hover:bg-hover'
										]}
									>
										{definition.title}
										{#if definition.count?.()}
											<span class="ms-1.5 text-2xs font-normal text-muted-foreground tabular-nums">
												{definition.count()}
											</span>
										{/if}
									</TabsTab>
								{/each}
							</TabsList>
						</Tabs>
						{#if current.filter}
							<Input
								type="search"
								class="my-auto w-44 @max-xl:order-last @max-xl:mx-2 @max-xl:mb-1 @max-xl:w-full"
								placeholder={labels.filterPanel}
								aria-label={labels.filterPanel}
								bind:value={panel.filter}
							/>
						{/if}
						{#each current.actions?.() ?? [] as action (action.id)}
							<IconButton
								icon={action.icon}
								label={action.label}
								class="my-auto"
								onclick={action.run}
							/>
						{/each}
						<IconButton
							icon={maxed ? ChevronDownIcon : ChevronUpIcon}
							label={labels.resizePanel}
							pressed={maxed}
							class="my-auto"
							onclick={() => {
								maxed = !maxed;
								controller.resize('panel', maxed ? '70%' : '30%');
							}}
						/>
						<IconButton
							icon={XIcon}
							label={labels.closePanel}
							class="my-auto"
							onclick={() => panel.hide()}
						/>
					</div>
					<div class="min-h-0 flex-1 overflow-y-auto">
						{#if body}
							{@const Panel = body}
							<Panel {...current.props} />
						{/if}
					</div>
				</section>
			{/if}
		</ResizablePanel>
	{/if}
</Resizable>
