import FileTextIcon from '@lucide/svelte/icons/file-text';
import FolderIcon from '@lucide/svelte/icons/folder';
import { applyMove, type TreeMove, type TreeNode } from '../lib';

const page = (id: string, label: string): TreeNode => ({
	id,
	label,
	icon: FileTextIcon,
	href: `/folder/${id}`
});
const folder = (id: string, label: string, children: TreeNode[]): TreeNode => ({
	id,
	label,
	icon: FolderIcon,
	children
});

/** The documents of the showcase. An app would ask its server to do these things. */
class Folders {
	items = $state.raw<TreeNode[]>([
		folder('contracts', 'Contracts', [
			folder('suppliers', 'Suppliers', [
				page('coffee', 'Coffee roaster'),
				page('bakery', 'Bakery')
			]),
			page('rent', 'Rent')
		]),
		folder('menus', 'Menus', [page('summer', 'Summer menu'), page('winter', 'Winter menu')]),
		folder('archive', 'Archive', []),
		page('opening', 'Opening hours')
	]);
	expanded = $state(['contracts', 'menus']);
	renaming = $state('');
	#next = 1;

	find(id: string, among = this.items): TreeNode | undefined {
		for (const item of among) {
			const found = item.id === id ? item : this.find(id, item.children ?? []);
			if (found) return found;
		}
		return undefined;
	}

	move(move: TreeMove) {
		this.items = applyMove(this.items, move);
	}

	rename(id: string, label: string) {
		this.#change(id, (item) => [{ ...item, label }]);
	}

	remove(id: string) {
		this.#change(id, () => []);
	}

	add(parent: string) {
		const item = page(`new-${this.#next++}`, 'New page');
		this.#change(parent, (one) => [{ ...one, children: [...(one.children ?? []), item] }]);
		if (!this.expanded.includes(parent)) this.expanded = [...this.expanded, parent];
		this.renaming = item.id;
	}

	#change(id: string, change: (item: TreeNode) => TreeNode[]) {
		const walk = (items: TreeNode[]): TreeNode[] =>
			items.flatMap((item) =>
				item.id === id
					? change(item)
					: [item.children ? { ...item, children: walk(item.children) } : item]
			);
		this.items = walk(this.items);
	}
}

export const folders = new Folders();
