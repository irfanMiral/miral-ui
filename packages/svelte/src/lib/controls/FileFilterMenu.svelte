<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import SlidersIcon from '@lucide/svelte/icons/sliders-horizontal';
	import {
		Menu,
		MenuContent,
		MenuGroup,
		MenuGroupLabel,
		MenuItemIndicator,
		MenuRadioGroup,
		MenuRadioItem,
		MenuTrigger
	} from '@ui-sdk/svelte/menu';
	import type { FileKind, FileLabels, FileSort } from './file-types';

	interface Props {
		labels: FileLabels;
		/** Kinds shown in the filter; hidden when empty. */
		kinds?: FileKind[];
		kind: string;
		sort: string;
		view: 'grid' | 'list';
	}
	let {
		labels,
		kinds,
		kind = $bindable(),
		sort = $bindable(),
		view = $bindable()
	}: Props = $props();

	// A menu entry needs a value, so "all kinds" cannot be the empty one.
	const ALL = '-';
	const kindList = $derived(kinds ?? (Object.keys(labels.kinds) as FileKind[]));
	const sorts = $derived(Object.keys(labels.sorts) as FileSort[]);
</script>

{#snippet group(
	name: string,
	value: string,
	items: { id: string; text: string }[],
	set: (id: string) => void
)}
	<MenuGroup>
		<MenuGroupLabel>{name}</MenuGroupLabel>
		<MenuRadioGroup {value} onValueChange={(id) => set(String(id))}>
			{#each items as { id, text } (id)}
				<MenuRadioItem value={id} closeOnSelect>
					<MenuItemIndicator><CheckIcon aria-hidden="true" /></MenuItemIndicator>
					{text}
				</MenuRadioItem>
			{/each}
		</MenuRadioGroup>
	</MenuGroup>
{/snippet}

<Menu>
	<MenuTrigger aria-label={labels.filters} title={labels.filters} class="miral-iconbutton">
		<SlidersIcon aria-hidden="true" />
	</MenuTrigger>
	<MenuContent aria-label={labels.filters} align="end" class="min-w-48">
		{#if kindList.length > 0}
			{@render group(
				labels.kind,
				kind || ALL,
				[
					{ id: ALL, text: labels.allKinds },
					...kindList.map((id) => ({ id, text: labels.kinds[id] }))
				],
				(id) => (kind = id === ALL ? '' : id)
			)}
		{/if}
		{@render group(
			labels.sort,
			sort,
			sorts.map((id) => ({ id, text: labels.sorts[id] })),
			(id) => (sort = id)
		)}
		{@render group(
			labels.view,
			view,
			[
				{ id: 'grid', text: labels.grid },
				{ id: 'list', text: labels.list }
			],
			(id) => (view = id as 'grid' | 'list')
		)}
	</MenuContent>
</Menu>
