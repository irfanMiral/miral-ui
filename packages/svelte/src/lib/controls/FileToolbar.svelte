<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import FolderPlusIcon from '@lucide/svelte/icons/folder-plus';
	import GridIcon from '@lucide/svelte/icons/layout-grid';
	import ListIcon from '@lucide/svelte/icons/list';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import IconButton from '../components/IconButton.svelte';
	import type { FileKind, FileLabels, FileSort } from './file-types';
	import FileFilterMenu from './FileFilterMenu.svelte';
	import FilePicker from './FilePicker.svelte';
	import Input from './Input.svelte';
	import Select from './Select.svelte';

	interface Props {
		labels: FileLabels;
		/** The tree is a menu and the toolbar has two rows. */
		phone: boolean;
		/** Kinds shown in the kind filter; hidden when empty. */
		kinds?: FileKind[];
		q: string;
		kind: string;
		sort: string;
		view: 'grid' | 'list';
		/** The upload button, with what it accepts; left out when nothing can be sent here. */
		upload?: { accept?: string; onpick: (file: File) => void };
		onnew?: () => void;
		/** The folders as menu entries, for a phone. */
		folders: { value: string; label: string }[];
		folder: string;
		onfolder: (id: string) => void;
		/** Rename, remove and new for the open folder, for a phone. */
		folderActions: { id: string; label: string; run: () => unknown }[];
	}
	let {
		labels,
		phone,
		kinds,
		q = $bindable(),
		kind = $bindable(),
		sort = $bindable(),
		view = $bindable(),
		upload,
		onnew,
		folders,
		folder,
		onfolder,
		folderActions
	}: Props = $props();

	const kindItems = $derived(
		(kinds ?? (Object.keys(labels.kinds) as FileKind[])).map((value) => ({
			value,
			label: labels.kinds[value]
		}))
	);
	const sorts = $derived(
		(Object.keys(labels.sorts) as FileSort[]).map((value) => ({
			value,
			label: labels.sorts[value]
		}))
	);
</script>

{#snippet search()}
	<Input
		type="search"
		class="min-w-0 flex-1"
		aria-label={labels.search}
		placeholder={labels.search}
		bind:value={q}
	/>
{/snippet}

{#snippet send()}
	{#if upload}
		<FilePicker
			variant="primary"
			label={labels.upload}
			accept={upload.accept}
			multiple
			onpick={upload.onpick}
		/>
	{/if}
{/snippet}

{#if phone}
	<div class="miral-files-row">
		<Select
			class="miral-files-fill"
			aria-label={labels.folders}
			items={folders}
			value={folder}
			onValueChange={onfolder}
		/>
		{#if folderActions.length}
			<Menu onAction={(id: string) => void folderActions.find((one) => one.id === id)?.run()}>
				<MenuTrigger
					aria-label={labels.folderActions}
					title={labels.folderActions}
					class="miral-iconbutton"
				>
					<EllipsisIcon aria-hidden="true" />
				</MenuTrigger>
				<MenuContent aria-label={labels.folderActions} align="end" class="min-w-44">
					{#each folderActions as action (action.id)}
						<MenuItem value={action.id}>{action.label}</MenuItem>
					{/each}
				</MenuContent>
			</Menu>
		{/if}
		{@render send()}
	</div>
	<div class="miral-files-row">
		{@render search()}
		<FileFilterMenu {labels} {kinds} bind:kind bind:sort bind:view />
	</div>
{:else}
	<div class="miral-files-row">
		{@render search()}
		{#if kindItems.length > 0}
			<Select
				class="miral-files-kind"
				aria-label={labels.kind}
				clearLabel={labels.allKinds}
				placeholder={labels.allKinds}
				items={kindItems}
				bind:value={kind}
			/>
		{/if}
		<Select class="miral-files-sort" aria-label={labels.sort} items={sorts} bind:value={sort} />
		<IconButton
			icon={GridIcon}
			label={labels.grid}
			pressed={view === 'grid'}
			onclick={() => (view = 'grid')}
		/>
		<IconButton
			icon={ListIcon}
			label={labels.list}
			pressed={view === 'list'}
			onclick={() => (view = 'list')}
		/>
		{#if onnew}<IconButton icon={FolderPlusIcon} label={labels.newFolder} onclick={onnew} />{/if}
		{@render send()}
	</div>
{/if}
