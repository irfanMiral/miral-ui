<script lang="ts" module>
	import type { Component } from 'svelte';

	export interface PanelItem {
		id: string;
		label: string;
		/** One line under the label. */
		hint?: string;
		icon?: Component<{ class?: string }>;
	}
	export interface PanelGroup {
		id: string;
		label: string;
		items: PanelItem[];
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from '../controls/Button.svelte';
	import Input from '../controls/Input.svelte';

	interface Props {
		groups: PanelGroup[];
		/** The item that is open. */
		active?: string;
		search?: string;
		searchLabel: string;
		empty: string;
		onopen: (id: string) => void;
		/** At the end of a row: a state, a lock. */
		end?: Snippet<[PanelItem, PanelGroup]>;
	}

	let { groups, active, search = $bindable(''), searchLabel, empty, onopen, end }: Props = $props();

	const shown = $derived(groups.filter((group) => group.items.length > 0));
</script>

<!-- A sidebar of things to open, like the extensions of an editor: a search field and named groups. -->
<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1">
	<Input bind:value={search} type="search" placeholder={searchLabel} aria-label={searchLabel} />
	{#each shown as group (group.id)}
		<section aria-label={group.label} class="flex flex-col gap-px">
			<h3 class="m-0 px-1 pt-1 text-xs font-medium text-muted-foreground">
				{group.label} ({group.items.length})
			</h3>
			{#each group.items as item (item.id)}
				<Button
					data-variant="ghost"
					class={[
						'!h-auto !items-start !justify-start gap-2.5 !border-0 !py-1.5 !text-start',
						active === item.id && '!bg-(--miral-selected)'
					]}
					aria-current={active === item.id ? 'page' : undefined}
					title={item.hint}
					onclick={() => onopen(item.id)}
				>
					{#if item.icon}
						<span
							class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-ui bg-muted text-primary"
						>
							<item.icon class="size-4" />
						</span>
					{/if}
					<span class="flex min-w-0 flex-1 flex-col">
						<strong class="truncate">{item.label}</strong>
						<span class="truncate font-normal text-muted-foreground">{item.hint}</span>
					</span>
					{@render end?.(item, group)}
				</Button>
			{/each}
		</section>
	{:else}
		<p class="m-0 px-1 text-muted-foreground">{empty}</p>
	{/each}
</div>
