<script lang="ts">
	import { Listbox, ListboxItem } from '@ui-sdk/svelte/listbox';
	import { tick } from 'svelte';
	import ActionMenu from './ActionMenu.svelte';
	import { formatDate, formatSize, kindIcon } from './file-format';
	import type { FileItem, FileLabels } from './file-types';
	import type { TreeAction } from './tree-types';
	import TreeRename from './TreeRename.svelte';

	interface Props {
		items: FileItem[];
		view: 'grid' | 'list';
		labels: FileLabels;
		/** Ids of the selected files. */
		selected?: string[];
		renaming?: string;
		/** Files can be dragged to a folder; off in the bin. */
		draggable?: boolean;
		/** Enter or a double click, on these files. */
		onopen: (items: FileItem[]) => void;
		onrename?: (item: FileItem, name: string) => unknown;
		onremove?: (items: FileItem[]) => unknown;
		/** The entries of the right click menu for these files. */
		actions: (items: FileItem[]) => TreeAction[];
	}

	let {
		items,
		view,
		labels,
		selected = $bindable([]),
		renaming = $bindable(''),
		draggable = true,
		onopen,
		onrename,
		onremove,
		actions
	}: Props = $props();

	let box = $state<HTMLElement>();
	let menu = $state<ActionMenu>();
	let highlighted = '';
	// Set while the steps made from a sideways arrow pass through the key handler again.
	let stepping = false;

	const byId = (ids: string[]) => items.filter((one) => ids.includes(one.id));
	/** The files a command is for: the selection when it holds the one pointed at, else that one. */
	const targets = (id: string) => byId(selected.includes(id) ? selected : [id]);
	const rowOf = (target: EventTarget | null) =>
		(target as Element | null)?.closest<HTMLElement>('[data-file]');

	/** In a grid the arrows also go sideways: left and right are one step, up and down a whole row. */
	function across(event: KeyboardEvent) {
		if (view !== 'grid' || stepping || event.defaultPrevented || renaming) return false;
		const key = event.key;
		if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return false;
		const first = box?.querySelector<HTMLElement>('[data-file]')?.offsetTop;
		const columns = [...(box?.querySelectorAll<HTMLElement>('[data-file]') ?? [])].filter(
			(one) => one.offsetTop === first
		).length;
		const rtl = box ? getComputedStyle(box).direction === 'rtl' : false;
		const down = key === 'ArrowDown' || key === (rtl ? 'ArrowLeft' : 'ArrowRight');
		const times = key === 'ArrowUp' || key === 'ArrowDown' ? columns : 1;
		event.preventDefault();
		event.stopPropagation();
		stepping = true;
		for (let n = 0; n < times; n++)
			event.target?.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: down ? 'ArrowDown' : 'ArrowUp',
					shiftKey: event.shiftKey,
					ctrlKey: event.ctrlKey,
					metaKey: event.metaKey,
					bubbles: true,
					cancelable: true
				})
			);
		stepping = false;
		return true;
	}

	function keys(event: KeyboardEvent) {
		if (renaming || event.target instanceof HTMLInputElement) return;
		const id = rowOf(event.target)?.dataset.file ?? highlighted;
		if (across(event) || !id) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			event.stopPropagation();
			onopen(targets(id));
		} else if (event.key === 'F2' && onrename) {
			event.preventDefault();
			renaming = id;
		} else if (event.key === 'Delete' && onremove) {
			event.preventDefault();
			void onremove(targets(id));
		}
	}

	function context(event: MouseEvent) {
		const id = rowOf(event.target)?.dataset.file;
		if (!id) return;
		if (!selected.includes(id)) selected = [id];
		menu?.open(event, actions(targets(id)));
	}

	async function renamed(item: FileItem, name?: string) {
		renaming = '';
		await tick();
		box?.querySelector<HTMLElement>(`[data-file="${CSS.escape(item.id)}"]`)?.focus();
		const text = name?.trim();
		if (text && text !== item.name) await onrename?.(item, text);
	}

	function drag(event: DragEvent, item: FileItem) {
		const ids = selected.includes(item.id) ? selected : [item.id];
		event.dataTransfer?.setData('application/x-miral-files', JSON.stringify(ids));
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
		if (!selected.includes(item.id)) selected = [item.id];
	}
</script>

{#snippet thumb(item: FileItem)}
	{const Icon = $derived(kindIcon[item.kind])}
	<span class="miral-file-thumb">
		{#if item.kind === 'image'}
			<img src={item.small ?? item.src} alt="" loading="lazy" draggable="false" />
		{:else}
			<Icon class="size-6" aria-hidden="true" />
		{/if}
	</span>
{/snippet}

{#snippet name(item: FileItem)}
	{#if renaming === item.id}
		<TreeRename name={item.name} ondone={(text) => void renamed(item, text)} />
	{:else}
		<span class="miral-file-name">{item.name}</span>
	{/if}
{/snippet}

<!-- Left and right belong to the list's own keys, so this wrapper only adds what a file needs. -->
<div
	role="presentation"
	bind:this={box}
	class="miral-files-items"
	data-view={view}
	onkeydowncapture={keys}
	oncontextmenu={context}
>
	{#if view === 'list'}
		<div class="miral-files-head" aria-hidden="true">
			<span></span>
			<span>{labels.columns.name}</span>
			<span class="miral-file-size">{labels.columns.size}</span>
			<span class="miral-file-changed">{labels.columns.changed}</span>
		</div>
	{/if}
	<Listbox
		multiple
		aria-label={labels.files}
		bind:value={selected}
		onHighlight={(value: string) => (highlighted = value)}
		class="miral-files-list"
	>
		{#each items as item (item.id)}
			<ListboxItem
				value={item.id}
				label={item.name}
				class="miral-file"
				data-file={item.id}
				draggable={draggable && renaming !== item.id ? 'true' : 'false'}
				ondragstart={(event: DragEvent) => drag(event, item)}
				ondblclick={() => onopen([item])}
			>
				{@render thumb(item)}
				{@render name(item)}
				{#if view === 'list'}
					<span class="miral-file-size">{formatSize(item.size)}</span>
					<span class="miral-file-changed">{formatDate(item.changed)}</span>
				{/if}
			</ListboxItem>
		{/each}
	</Listbox>
</div>
<ActionMenu bind:this={menu} label={labels.files} />
