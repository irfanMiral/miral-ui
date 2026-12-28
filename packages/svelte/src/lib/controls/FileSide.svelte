<script lang="ts">
	import { BIN } from './file-folders';
	import { formatSize } from './file-format';
	import type { FileLabels, FileRoom } from './file-types';
	import Progress from './Progress.svelte';
	import Tree from './Tree.svelte';
	import type { TreeAction, TreeNode } from './tree-types';

	interface Props {
		items: TreeNode[];
		labels: FileLabels;
		/** The open folder, or the bin. */
		active: string;
		expanded?: string[];
		renaming?: string;
		room?: FileRoom;
		/** Files of ours dropped on a folder move there; those from the computer upload there. */
		canMove: boolean;
		canUpload: boolean;
		onopen: (id: string) => void;
		onrename?: (id: string, name: string) => unknown;
		actions: (node: TreeNode) => TreeAction[];
		onmoveto: (ids: string[], folder: string) => void;
		onsend: (files: File[], folder: string) => void;
	}
	let {
		items,
		labels,
		active,
		expanded = $bindable([]),
		renaming = $bindable(''),
		room,
		canMove,
		canUpload,
		onopen,
		onrename,
		actions,
		onmoveto,
		onsend
	}: Props = $props();

	// The bin is not a folder: it has no name to change.
	$effect(() => {
		if (renaming === BIN) renaming = '';
	});

	const carries = (event: DragEvent, type: string) => event.dataTransfer?.types.includes(type);
	const rowAt = (event: DragEvent) => {
		const row = (event.target as Element).closest<HTMLElement>('[data-tree-row]');
		return row?.dataset.treeRow === BIN ? null : row;
	};
	let marked: HTMLElement | null = null;
	function mark(row: HTMLElement | null) {
		if (marked === row) return;
		marked?.removeAttribute('data-drop-folder');
		row?.setAttribute('data-drop-folder', '');
		marked = row;
	}
	function over(event: DragEvent) {
		const row = rowAt(event);
		const moving = canMove && carries(event, 'application/x-miral-files');
		const sending = canUpload && carries(event, 'Files');
		if (!row || !(moving || sending)) return mark(null);
		event.preventDefault();
		mark(row);
	}
	function drop(event: DragEvent) {
		const row = rowAt(event);
		mark(null);
		const target = row?.dataset.treeRow;
		if (!target) return;
		const ours = event.dataTransfer?.getData('application/x-miral-files');
		if (ours && canMove) onmoveto(JSON.parse(ours) as string[], target);
		else if (event.dataTransfer?.files.length && canUpload)
			onsend([...event.dataTransfer.files], target);
		else return;
		event.preventDefault();
	}
</script>

<div
	class="miral-files-side"
	role="presentation"
	ondragover={over}
	ondragleave={() => mark(null)}
	ondrop={drop}
>
	<Tree
		label={labels.folders}
		{items}
		bind:expanded
		bind:renaming
		{active}
		{onopen}
		onrename={onrename ? (id, name) => (id === BIN ? undefined : onrename(id, name)) : undefined}
		{actions}
	/>
	{#if room}
		<div class="mt-auto flex flex-col gap-1 text-xs text-muted-foreground">
			{#if room.total}
				<Progress
					bare
					size="sm"
					value={room.used}
					max={room.total}
					aria-label={labels.room(formatSize(room.used), formatSize(room.total))}
				/>
			{/if}
			<span>
				{labels.room(formatSize(room.used), room.total ? formatSize(room.total) : undefined)}
			</span>
		</div>
	{/if}
</div>
