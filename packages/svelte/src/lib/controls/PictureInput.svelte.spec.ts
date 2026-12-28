import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PictureInput from './PictureInput.svelte';
import type { FileSource } from './file-types';
import type { PictureSource } from './picture-types';
import type { FormField } from '../views/types';

const dot = (color: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg"><rect width="9" height="9" fill="${color}"/></svg>`)}`;
const kept = [
	{ src: dot('red'), name: 'Summer' },
	{ src: dot('blue'), name: 'Winter' }
];
const source = (more: Partial<PictureSource> = {}): PictureSource => ({
	search: async (query) => kept.filter((one) => one.name.toLowerCase().includes(query)),
	upload: async () => dot('green'),
	errorText: (error) => (error as Error).message,
	labels: {
		choose: 'Choose a picture',
		change: 'Change',
		remove: 'Remove',
		upload: 'Upload',
		uploading: 'Uploading',
		search: 'Search pictures',
		empty: 'No pictures',
		address: 'Address',
		apply: 'Use',
		close: 'Close'
	},
	...more
});
const button = (name: string) => page.getByRole('button', { name, exact: true });

describe('PictureInput', () => {
	it('takes a picture that is there already', async () => {
		const onValueChange = vi.fn();
		await render(PictureInput, { label: 'Logo', source: source(), onValueChange });
		await button('Choose a picture').click();
		await page.getByRole('searchbox').fill('win');
		await expect.element(button('Summer')).not.toBeInTheDocument();
		await button('Winter').click();
		expect(onValueChange).toHaveBeenLastCalledWith(kept[1].src);
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await button('Remove').click();
		expect(onValueChange).toHaveBeenLastCalledWith('');
		await expect.element(button('Choose a picture')).toBeVisible();
	});

	it('takes the address of a picture kept elsewhere', async () => {
		const onValueChange = vi.fn();
		await render(PictureInput, { label: 'Logo', source: source(), onValueChange });
		await button('Choose a picture').click();
		await page.getByRole('textbox', { name: 'Address' }).fill(` ${kept[0].src} `);
		await button('Use').click();
		expect(onValueChange).toHaveBeenLastCalledWith(kept[0].src);
	});

	it('stores a file that is dropped on it, and says when that fails', async () => {
		const upload = vi
			.fn()
			.mockRejectedValueOnce(new Error('Too large'))
			.mockResolvedValue(kept[0].src);
		const onValueChange = vi.fn();
		await render(PictureInput, { label: 'Logo', source: source({ upload }), onValueChange });
		const drop = () => {
			const dataTransfer = new DataTransfer();
			dataTransfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }));
			const event = new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true });
			page.getByRole('group', { name: 'Logo' }).element().dispatchEvent(event);
		};
		drop();
		await expect.element(page.getByRole('alert')).toHaveTextContent('Too large');
		expect(onValueChange).not.toHaveBeenCalled();
		drop();
		await vi.waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(kept[0].src));
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	});

	it('opens a file manager when given a FileSource without a cast, and takes the address of a file', async () => {
		const onValueChange = vi.fn();
		const files: FileSource = {
			folders: async () => [{ id: 'a', name: 'Alpha', children: [] }],
			list: async () => ({
				items: [
					{
						id: '1',
						name: 'Cat.png',
						kind: 'image',
						src: kept[0].src,
						size: 10,
						changed: '2026-12-01T00:00:00Z',
						folder: 'a'
					}
				]
			}),
			errorText: String,
			labels: {
				files: 'Files',
				folders: 'Folders',
				path: 'Path',
				search: 'Search',
				kind: 'Kind',
				allKinds: 'All',
				kinds: {
					image: 'Pictures',
					document: 'Documents',
					video: 'Videos',
					audio: 'Audio',
					archive: 'Archives',
					other: 'Other'
				},
				sort: 'Order',
				sorts: {
					name: 'Name',
					'-name': 'Name down',
					changed: 'Old',
					'-changed': 'New',
					size: 'Small',
					'-size': 'Large'
				},
				view: 'View',
				grid: 'Grid',
				list: 'List',
				upload: 'Upload',
				newFolder: 'New folder',
				newFolderName: 'Untitled',
				open: 'Open',
				rename: 'Rename',
				remove: 'Remove',
				replace: 'Replace',
				renameFolder: 'Rename folder',
				removeFolder: 'Delete folder',
				move: 'Move',
				moveTitle: (count) => `Move ${count}`,
				moveHere: 'Move here',
				bin: 'Bin',
				restore: 'Restore',
				purge: 'Purge',
				purgeTitle: (count) => `Purge ${count}`,
				actions: 'Actions',
				clearSelection: 'Clear',
				folderActions: 'Folder actions',
				filters: 'Filters',
				pick: 'Choose a picture',
				close: 'Close',
				cancel: 'Cancel',
				retry: 'Retry',
				dismiss: 'Dismiss',
				failed: 'Failed',
				loading: 'Loading',
				empty: 'Empty',
				columns: { name: 'Name', size: 'Size', changed: 'Changed' },
				removeTitle: (count) => `Remove ${count}`,
				removeFolderTitle: (name) => `Remove ${name}`,
				uploading: (name, percent) => `${name} ${percent}`,
				room: (used) => used,
				selected: (count) => `${count} chosen`
			}
		};
		const field: FormField = { name: 'logo', label: 'Logo', type: 'picture', pictures: files };
		expect(field.pictures).toBe(files);
		await render(PictureInput, { label: 'Logo', source: files, onValueChange });
		await button('Choose a picture').click();
		await expect.element(page.getByRole('tree', { name: 'Folders' })).toBeVisible();
		expect(page.getByRole('combobox', { name: 'Kind' }).query()).toBeNull();
		await page.getByRole('option', { name: 'Cat.png' }).dblClick();
		await vi.waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(kept[0].src));
	});
});
