<!-- A search field over a tree that scrolls by itself: the list of a side panel. The scroll position can
     be kept outside, so a panel that is left and come back to stands where it stood. -->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import { onMount, tick } from 'svelte';
	import Text from '../components/Text.svelte';
	import Input from '../controls/Input.svelte';
	import Tree from '../controls/Tree.svelte';
	import type { TreeAction, TreeNode } from '../controls/tree-types';

	interface Props {
		/** Names the tree for screen readers. */
		label: string;
		items: TreeNode[];
		/** Names the search field, and is its hint. */
		searchLabel: string;
		search?: string;
		/** Ids of the open branches. */
		expanded?: string[];
		active?: string;
		actions?: (item: TreeNode) => TreeAction[];
		onopen?: (id: string) => void;
		/** How far the tree is scrolled. Put back when the pane is shown. */
		top?: number;
		/** Words shown under the tree when it has nothing to show. */
		empty?: string;
	}

	let {
		label,
		items,
		searchLabel,
		search = $bindable(''),
		expanded = $bindable([]),
		active,
		actions,
		onopen,
		top = $bindable(0),
		empty
	}: Props = $props();

	let scroller = $state<HTMLElement>();
	onMount(() => {
		// The rows are measured a frame after they are drawn.
		void tick().then(() => requestAnimationFrame(() => scroller && (scroller.scrollTop = top)));
	});
</script>

<div class="relative shrink-0">
	<SearchIcon
		class="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<Input
		type="search"
		bind:value={search}
		aria-label={searchLabel}
		placeholder={searchLabel}
		class="ps-8"
	/>
</div>
<div
	class="min-h-0 flex-1 overflow-y-auto"
	bind:this={scroller}
	onscroll={() => scroller && (top = scroller.scrollTop)}
>
	<Tree {label} {items} bind:expanded {active} {onopen} {actions} />
	{#if empty}<div class="px-2 py-1"><Text tone="muted">{empty}</Text></div>{/if}
</div>
