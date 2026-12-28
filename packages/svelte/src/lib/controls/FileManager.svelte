<script lang="ts">
	import { untrack } from 'svelte';
	import Button from './Button.svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import { fileActions, folderActions, selectionActions } from './file-actions';
	import { BIN, findFolder, folderNodes, folderOptions, pathTo } from './file-folders';
	import { kindFromAccept } from './file-format';
	import { FileStore } from './file-store.svelte';
	import type { FileItem, FileKind, FileSort, FileSource } from './file-types';
	import FileItems from './FileItems.svelte';
	import FileMoveDialog from './FileMoveDialog.svelte';
	import FileSelectionBar from './FileSelectionBar.svelte';
	import FileSide from './FileSide.svelte';
	import FileToolbar from './FileToolbar.svelte';
	import FileUploads from './FileUploads.svelte';

	interface Props {
		source: FileSource;
		/** `pick` is for choosing files for something else, like a form field. */
		mode?: 'manage' | 'pick';
		/** In `pick` mode, whether more than one file can be taken. */
		multiple?: boolean;
		/** Allowed file kinds. With one kind in `pick` mode, the kind filter is hidden and only that kind is asked for. */
		kinds?: FileKind[];
		/** Shows the upload button in the toolbar. Set to `false` when the page keeps its own button in the head and calls `upload()`. */
		showUpload?: boolean;
		/** The open folder. */
		folder?: string;
		/** Takes the selected files: Enter, a double click or the pick button, in `pick` mode. */
		onpick?: (items: FileItem[]) => void;
		/** Whatever is selected changes, so the app can show details of it beside the files. */
		onselect?: (items: FileItem[]) => void;
		/** Opens a file in `manage` mode. Without it the file opens in a new tab. */
		onopen?: (item: FileItem) => void;
		/** Takes the height of what holds it, instead of its own. */
		fill?: boolean;
	}

	let {
		source,
		mode = 'manage',
		multiple = false,
		kinds,
		showUpload = true,
		folder = $bindable(''),
		onpick,
		onselect,
		onopen,
		fill = false
	}: Props = $props();
	const words = $derived(source.labels);

	let expanded = $state<string[]>([]);
	let renamingFolder = $state('');
	let renaming = $state('');
	let view = $state<'grid' | 'list'>('grid');
	let q = $state('');
	let kind = $state('');
	let sort = $state<string>('name');
	let selected = $state<string[]>([]);
	let over = $state(false);
	let width = $state(0);
	let inBin = $state(false);
	let asking = $state.raw<{ title: string; label: string; run: () => unknown }>();
	let asked = $state(false);
	let moving = $state<string[]>([]);
	let movingOpen = $state(false);
	let replacing = $state('');
	let replaceInput: HTMLInputElement | undefined = $state();
	let uploadInput: HTMLInputElement | undefined = $state();

	const phone = $derived(width > 0 && width < 768);
	const many = $derived(mode === 'manage' || multiple);
	const bin = $derived(source.bin);
	// Where the person is, so an answer for another place can be told from one for this place.
	const place = $derived(inBin ? BIN : folder);
	const canDrop = $derived(!inBin && !!source.upload);

	const store = new FileStore(
		() => source,
		() => place,
		(ids) => (selected = selected.filter((id) => !ids.includes(id)))
	);
	const chosen = $derived(store.items.filter((one) => selected.includes(one.id)));

	const allKinds = $derived(Object.keys(words.kinds) as FileKind[]);
	const acceptKind = $derived(mode === 'pick' ? kindFromAccept(source.accept) : undefined);
	const allowedKinds = $derived(kinds?.length ? kinds : acceptKind ? [acceptKind] : allKinds);
	const singleKind = $derived(mode === 'pick' && allowedKinds.length <= 1);
	const fixedKind = $derived(singleKind ? allowedKinds[0] : undefined);
	const filterKinds = $derived(singleKind ? [] : allowedKinds);

	async function loadFolders() {
		const nodes = await store.loadFolders();
		if (nodes && !inBin && (!folder || !findFolder(nodes, folder))) folder = nodes[0]?.id ?? '';
	}
	$effect(() => {
		void untrack(loadFolders);
		untrack(() => store.loadRoom());
	});
	$effect(() => {
		if (inBin && !bin) inBin = false;
	});

	const path = $derived(inBin ? [{ id: BIN, name: words.bin }] : pathTo(store.tree, folder));
	const nodes = $derived(folderNodes(store.tree, bin ? words.bin : undefined));
	const flat = $derived(folderOptions(store.tree, bin ? words.bin : undefined));
	const go = (id: string) => {
		inBin = id === BIN;
		if (!inBin) folder = id;
	};

	function fetchPage(cursor?: string) {
		const activeKind =
			fixedKind ??
			(kind && allowedKinds.includes(kind as FileKind) ? (kind as FileKind) : undefined);
		return store.loadPage({ folder, inBin, q, kind: activeKind, sort: sort as FileSort }, cursor);
	}
	$effect(() => {
		if (!folder && !inBin) return;
		void [q, kind, fixedKind, sort, inBin, folder];
		untrack(() => {
			selected = [];
			renaming = '';
		});
		const wait = setTimeout(() => void fetchPage(), untrack(() => store.loaded) ? 250 : 0);
		return () => {
			clearTimeout(wait);
			store.abort();
		};
	});

	const more = store.more((cursor) => void fetchPage(cursor));

	$effect(() => {
		if (!many && selected.length > 1) selected = [selected[selected.length - 1]];
	});
	$effect(() => {
		const now = chosen;
		untrack(() => onselect?.(now));
	});

	const send = (files: File[], target = folder) => store.send(files, inBin ? BIN : target);

	/** Opens the file chooser, or sends the given files to the open folder. */
	export function upload(files?: File[] | FileList) {
		if (!canDrop || !folder) return;
		if (files) send([...files]);
		else uploadInput?.click();
	}

	function open(picked: FileItem[]) {
		if (picked.length === 0 || inBin) return;
		if (mode === 'pick') onpick?.(many ? picked : picked.slice(0, 1));
		else if (onopen) onopen(picked[0]);
		else window.open(picked[0].src, '_blank', 'noopener');
	}

	function ask(title: string, label: string, run: () => unknown) {
		asking = { title, label, run };
		asked = true;
	}
	const remove = (picked: FileItem[]) =>
		ask(words.removeTitle(picked.length), words.remove, () =>
			store.remove(picked.map((one) => one.id))
		);
	const purge = (picked: FileItem[]) =>
		ask(words.purgeTitle(picked.length), words.purge, () =>
			store.purge(picked.map((one) => one.id))
		);
	const askMove = (picked: FileItem[]) => {
		moving = picked.map((one) => one.id);
		movingOpen = true;
	};
	async function addFolder() {
		const parent = folder;
		const made = await store.guard(source.createFolder!(parent, words.newFolderName));
		if (!made) return;
		await loadFolders();
		if (!expanded.includes(parent)) expanded = [...expanded, parent];
		renamingFolder = made.id;
	}
	async function renameFolder(id: string, name: string) {
		if (await store.succeeded(source.renameFolder!(id, name))) await loadFolders();
	}
	const removeFolder = (id: string) =>
		ask(words.removeFolderTitle(findFolder(store.tree, id)?.name ?? ''), words.remove, async () => {
			if (!(await store.succeeded(source.removeFolder!(id)))) return;
			if (path.some((one) => one.id === id)) folder = '';
			await loadFolders();
		});
	const pickFile = (id: string) => {
		replacing = id;
		replaceInput?.click();
	};

	const fileRun = {
		open,
		move: askMove,
		rename: (id: string) => (renaming = id),
		replace: pickFile,
		remove,
		restore: (picked: FileItem[]) => void store.restore(picked.map((one) => one.id)),
		purge
	};
	const folderRun = {
		create: (id: string) => ((folder = id), void addFolder()),
		rename: (id: string) => (renamingFolder = id),
		remove: removeFolder
	};
	const barActions = $derived(selectionActions(source, inBin, chosen, fileRun));
	const mainDrop = {
		ondragover: (event: DragEvent) => {
			if (!event.dataTransfer?.types.includes('Files') || !canDrop) return;
			event.preventDefault();
			over = true;
		},
		ondragleave: (event: DragEvent) => {
			if (!(event.currentTarget as Element).contains(event.relatedTarget as Node)) over = false;
		},
		ondrop: (event: DragEvent) => {
			over = false;
			if (!event.dataTransfer?.types.includes('Files') || !canDrop) return;
			event.preventDefault();
			send([...(event.dataTransfer?.files ?? [])]);
		}
	};
</script>

<!-- A folder tree beside the files of the open folder, as a page and as the dialog of a picture field. -->
<div
	class={['@container min-w-0', fill ? 'h-full' : 'h-[clamp(22rem,70dvh,40rem)]']}
	bind:clientWidth={width}
>
	<div class="miral-files h-full" data-phone={phone || undefined}>
		<FileSide
			items={nodes}
			labels={words}
			active={inBin ? BIN : folder}
			bind:expanded
			bind:renaming={renamingFolder}
			room={store.room}
			canMove={!inBin && !!source.move}
			canUpload={canDrop}
			onopen={go}
			onrename={source.renameFolder ? renameFolder : undefined}
			actions={(node) => folderActions(source, node.id, folderRun)}
			onmoveto={(ids, target) => void store.moveTo(ids, target, folder)}
			onsend={send}
		/>

		<div class={['miral-files-main', over && 'miral-files-drop']} role="presentation" {...mainDrop}>
			{#if mode === 'manage' && chosen.length && barActions.length}
				<FileSelectionBar
					count={chosen.length}
					actions={barActions}
					labels={words}
					onclear={() => (selected = [])}
				/>
			{:else}
				{#if !phone}
					<nav aria-label={words.path}>
						<ol class="miral-files-path">
							{#each path as node (node.id)}
								<li>
									<button type="button" onclick={() => go(node.id)}>{node.name}</button>
								</li>
							{/each}
						</ol>
					</nav>
				{/if}
				<FileToolbar
					labels={words}
					{phone}
					kinds={filterKinds}
					bind:q
					bind:kind
					bind:sort
					bind:view
					upload={showUpload && canDrop
						? { accept: source.accept, onpick: (file) => send([file]) }
						: undefined}
					onnew={source.createFolder && !inBin ? () => void addFolder() : undefined}
					folders={flat}
					folder={inBin ? BIN : folder}
					onfolder={go}
					folderActions={phone && !inBin ? folderActions(source, folder, folderRun) : []}
				/>
			{/if}
			{#if store.problem}<p role="alert" class="m-0 text-danger">{store.problem}</p>{/if}
			{#if store.uploads.list.length}
				<FileUploads
					uploads={store.uploads.list}
					labels={words}
					onretry={(id) => store.uploads.retry(id)}
					ondismiss={(id) => store.uploads.dismiss(id)}
				/>
			{/if}
			<div class="miral-files-scroll">
				{#if store.items.length}
					<FileItems
						items={store.items}
						{view}
						labels={words}
						bind:selected
						bind:renaming
						draggable={!inBin}
						onopen={open}
						onrename={source.rename && !inBin
							? (item, name) => store.rename(item, name)
							: undefined}
						onremove={inBin ? (bin?.purge ? purge : undefined) : source.remove ? remove : undefined}
						actions={(picked) => fileActions(source, inBin, picked, fileRun)}
					/>
					{#key store.items.length}
						{#if store.next}<div {@attach more} class="h-px"></div>{/if}
					{/key}
				{:else if store.loaded && !store.loading}
					<p class="m-0 text-muted-foreground">{words.empty}</p>
				{/if}
				{#if store.loading}
					<p class="m-0 text-muted-foreground" role="status">{words.loading}</p>
				{/if}
			</div>
			{#if mode === 'pick'}
				<div class="flex items-center justify-end gap-3">
					<span class="text-sm text-muted-foreground">{words.selected(chosen.length)}</span>
					<Button
						type="button"
						variant="primary"
						disabled={chosen.length === 0}
						onclick={() => open(chosen)}
					>
						{words.pick}
					</Button>
				</div>
			{/if}
		</div>
	</div>
</div>

{#if source.upload}
	<input
		bind:this={uploadInput}
		type="file"
		hidden
		multiple
		accept={source.accept}
		onchange={(event) => {
			const files = [...(event.currentTarget.files ?? [])];
			event.currentTarget.value = '';
			if (files.length) send(files);
		}}
	/>
{/if}
<input
	bind:this={replaceInput}
	type="file"
	hidden
	accept={source.accept}
	onchange={(event) => {
		const file = event.currentTarget.files?.[0];
		event.currentTarget.value = '';
		if (file && replacing) store.uploads.add([file], folder, replacing);
		replacing = '';
	}}
/>
{#if asking}
	<ConfirmDialog
		bind:open={asked}
		title={asking.title}
		confirmLabel={asking.label}
		cancelLabel={words.cancel}
		danger
		onconfirm={asking.run}
	/>
{/if}
<FileMoveDialog
	bind:open={movingOpen}
	folders={store.tree}
	from={folder}
	count={moving.length}
	labels={words}
	onmove={(target) => void store.moveTo(moving, target, folder)}
/>
