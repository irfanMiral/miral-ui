<script lang="ts">
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { applyMove, type TreeMove } from '../utils/tree-moves';
	import { untrack } from 'svelte';
	import Tree from './Tree.svelte';
	import type { TreeNode } from './tree-types';

	interface Props {
		active?: string;
		onmove?: (move: TreeMove) => void;
		onopen?: (id: string) => void;
		onrename?: (id: string, name: string) => void;
		ondelete?: (id: string) => void;
	}
	const { active, onmove, onopen, onrename, ondelete }: Props = $props();

	let items = $state.raw<TreeNode[]>([
		{
			id: 'drinks',
			label: 'Drinks',
			children: [
				{ id: 'tea', label: 'Tea' },
				{ id: 'coffee', label: 'Coffee' }
			]
		},
		{ id: 'food', label: 'Food', children: [] },
		{ id: 'note', label: 'Note', badge: 4 }
	]);
	let expanded = $state(untrack(() => (active ? [] : ['drinks'])));
</script>

<Tree
	label="Menu"
	{items}
	{active}
	bind:expanded
	{onopen}
	{onrename}
	onmove={async (move) => {
		onmove?.(move);
		await Promise.resolve();
		items = applyMove(items, move);
	}}
	actions={(item) => [
		{ id: 'delete', label: 'Delete', icon: Trash2Icon, run: () => ondelete?.(item.id) }
	]}
/>
