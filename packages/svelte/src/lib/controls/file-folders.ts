import FolderIcon from '@lucide/svelte/icons/folder';
import TrashIcon from '@lucide/svelte/icons/trash-2';
import type { FolderNode } from './file-types';
import type { TreeNode } from './tree-types';

/** The id of the bin among the folders. A folder of the source never has it. */
export const BIN = '__miral-files-bin__';

export function findFolder(nodes: FolderNode[], id: string): FolderNode | undefined {
	for (const node of nodes) {
		const found = node.id === id ? node : node.children && findFolder(node.children, id);
		if (found) return found;
	}
}

export function pathTo(nodes: FolderNode[], id: string): FolderNode[] {
	for (const node of nodes) {
		if (node.id === id) return [node];
		const inside = node.children ? pathTo(node.children, id) : [];
		if (inside.length) return [node, ...inside];
	}
	return [];
}

/** An empty list of children is a folder without any, so it gets no arrow. */
export const toTreeNode = (node: FolderNode): TreeNode => ({
	id: node.id,
	label: node.name,
	icon: FolderIcon,
	children: node.children?.length ? node.children.map(toTreeNode) : undefined
});

/** Every folder in reading order, named by its whole path so a closed menu says where it is. */
export function flatFolders(nodes: FolderNode[]): { value: string; label: string }[] {
	const out: { value: string; label: string }[] = [];
	const walk = (list: FolderNode[], above: string) =>
		list.forEach((node) => {
			const label = above ? `${above} / ${node.name}` : node.name;
			out.push({ value: node.id, label });
			if (node.children) walk(node.children, label);
		});
	walk(nodes, '');
	return out;
}

export const folderNodes = (tree: FolderNode[], binLabel?: string): TreeNode[] => [
	...tree.map(toTreeNode),
	...(binLabel ? [{ id: BIN, label: binLabel, icon: TrashIcon }] : [])
];

export const folderOptions = (tree: FolderNode[], binLabel?: string) => [
	...flatFolders(tree),
	...(binLabel ? [{ value: BIN, label: binLabel }] : [])
];
