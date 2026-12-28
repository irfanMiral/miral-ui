import FolderInputIcon from '@lucide/svelte/icons/folder-input';
import FolderPlusIcon from '@lucide/svelte/icons/folder-plus';
import PencilIcon from '@lucide/svelte/icons/pencil';
import ReplaceIcon from '@lucide/svelte/icons/replace';
import RestoreIcon from '@lucide/svelte/icons/archive-restore';
import TrashIcon from '@lucide/svelte/icons/trash-2';
import { BIN } from './file-folders';
import type { FileItem, FileSource } from './file-types';
import type { SelectionAction } from './FileSelectionBar.svelte';
import type { TreeAction } from './tree-types';

export interface FileActionHandlers {
	open: (items: FileItem[]) => void;
	move: (items: FileItem[]) => void;
	rename: (id: string) => void;
	replace: (id: string) => void;
	remove: (items: FileItem[]) => void;
	restore: (items: FileItem[]) => void;
	purge: (items: FileItem[]) => void;
}

export interface FolderActionHandlers {
	create: (id: string) => void;
	rename: (id: string) => void;
	remove: (id: string) => void;
}

export function fileActions(
	source: FileSource,
	inBin: boolean,
	list: FileItem[],
	run: FileActionHandlers
): TreeAction[] {
	const words = source.labels;
	if (inBin) {
		return [
			{ id: 'restore', label: words.restore, run: () => run.restore(list) },
			...(source.bin?.purge
				? [{ id: 'purge', label: words.purge, run: () => run.purge(list) }]
				: [])
		];
	}
	return [
		{ id: 'open', label: words.open, run: () => run.open(list) },
		...(source.move ? [{ id: 'move', label: words.move, run: () => run.move(list) }] : []),
		...(source.rename && list.length === 1
			? [{ id: 'rename', label: words.rename, run: () => run.rename(list[0].id) }]
			: []),
		...(source.replace && list.length === 1
			? [{ id: 'replace', label: words.replace, run: () => run.replace(list[0].id) }]
			: []),
		...(source.remove ? [{ id: 'remove', label: words.remove, run: () => run.remove(list) }] : [])
	];
}

export function selectionActions(
	source: FileSource,
	inBin: boolean,
	chosen: FileItem[],
	run: Omit<FileActionHandlers, 'open'>
): SelectionAction[] {
	const words = source.labels;
	if (inBin) {
		return [
			{ id: 'restore', label: words.restore, icon: RestoreIcon, run: () => run.restore(chosen) },
			...(source.bin?.purge
				? [{ id: 'purge', label: words.purge, icon: TrashIcon, run: () => run.purge(chosen) }]
				: [])
		];
	}
	return [
		...(source.move
			? [{ id: 'move', label: words.move, icon: FolderInputIcon, run: () => run.move(chosen) }]
			: []),
		...(source.rename && chosen.length === 1
			? [
					{
						id: 'rename',
						label: words.rename,
						icon: PencilIcon,
						run: () => run.rename(chosen[0].id)
					}
				]
			: []),
		...(source.replace && chosen.length === 1
			? [
					{
						id: 'replace',
						label: words.replace,
						icon: ReplaceIcon,
						run: () => run.replace(chosen[0].id)
					}
				]
			: []),
		...(source.remove
			? [{ id: 'remove', label: words.remove, icon: TrashIcon, run: () => run.remove(chosen) }]
			: [])
	];
}

export function folderActions(
	source: FileSource,
	id: string,
	run: FolderActionHandlers
): TreeAction[] {
	if (id === BIN) return [];
	const words = source.labels;
	return [
		...(source.createFolder
			? [
					{
						id: 'new',
						label: words.newFolder,
						icon: FolderPlusIcon,
						run: () => run.create(id)
					}
				]
			: []),
		...(source.renameFolder
			? [
					{
						id: 'rename',
						label: words.renameFolder,
						menuOnly: true,
						run: () => run.rename(id)
					}
				]
			: []),
		...(source.removeFolder
			? [
					{
						id: 'remove',
						label: words.removeFolder,
						menuOnly: true,
						run: () => run.remove(id)
					}
				]
			: [])
	];
}
