<script lang="ts">
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import { toTreeNode } from './file-folders';
	import type { FileLabels, FolderNode } from './file-types';
	import Tree from './Tree.svelte';

	interface Props {
		open: boolean;
		folders: FolderNode[];
		/** The folder the files are in now; they cannot move there. */
		from: string;
		count: number;
		labels: FileLabels;
		onmove: (folder: string) => void;
	}
	let { open = $bindable(), folders, from, count, labels, onmove }: Props = $props();

	let target = $state('');
	let expanded = $state<string[]>([]);
	const nodes = $derived(folders.map(toTreeNode));

	// Each time it opens, the folders show in full and nothing is chosen yet.
	$effect(() => {
		if (!open) return;
		target = '';
		const all: string[] = [];
		const walk = (list: FolderNode[]) =>
			list.forEach((node) => {
				if (node.children?.length) all.push(node.id);
				if (node.children) walk(node.children);
			});
		walk(folders);
		expanded = all;
	});
</script>

<!-- Pressing or Enter on a folder chooses it; the button moves. Works the same by touch and by keys. -->
<Dialog bind:open title={labels.moveTitle(count)} closeLabel={labels.close}>
	<div class="max-h-[min(20rem,50dvh)] overflow-y-auto">
		<Tree
			label={labels.folders}
			items={nodes}
			bind:expanded
			active={target || undefined}
			onopen={(id) => (target = id)}
		/>
	</div>
	{#snippet footer()}
		<Button type="button" data-variant="ghost" onclick={() => (open = false)}>
			{labels.cancel}
		</Button>
		<Button
			type="button"
			disabled={!target || target === from}
			onclick={() => {
				open = false;
				onmove(target);
			}}
		>
			{labels.moveHere}
		</Button>
	{/snippet}
</Dialog>
