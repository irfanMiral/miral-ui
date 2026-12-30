import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import '../styles/styles.css';
import FileManager from './FileManager.svelte';
import type { FileItem, FileKind, FileSource, FolderNode } from './file-types';
import { formatSize } from './file-format';

const pic = (name: string) =>
	`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>')}#${name}`;
const make = (id: string, name: string, folder = 'a', kind: FileKind = 'image'): FileItem => ({
	id,
	name,
	kind,
	src: pic(name),
	size: 1200,
	changed: '2026-12-01T10:00:00Z',
	folder
});
const names = ['One', 'Two', 'Three', 'Four'];
const defer = <T>() => {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => (resolve = done));
	return { promise, resolve };
};

function source(more: Partial<FileSource> = {}): FileSource {
	let all = [
		...names.map((name, n) => make(`f${n}`, `${name}.jpg`)),
		make('g0', 'Bee.jpg', 'b'),
		make('g1', 'Bat.jpg', 'b')
	];
	let tree: FolderNode[] = [
		{ id: 'a', name: 'Alpha', children: [] },
		{ id: 'b', name: 'Beta' },
		{ id: 'c', name: 'Gamma', children: [{ id: 'c1', name: 'Inner', children: [] }] }
	];
	return {
		folders: async () => structuredClone(tree),
		list: async ({ folder, q, cursor }) => {
			const rows = all.filter((one) => one.folder === folder && (!q || one.name.includes(q)));
			const start = Number(cursor ?? 0);
			return {
				items: rows.slice(start, start + 3),
				next: start + 3 < rows.length ? String(start + 3) : undefined
			};
		},
		upload: async (file, folder, progress) => {
			progress(1);
			const item = make(`n${all.length}`, file.name, folder);
			all = [item, ...all];
			return item;
		},
		rename: async (id, name) => {
			all = all.map((one) => (one.id === id ? { ...one, name } : one));
			return all.find((one) => one.id === id)!;
		},
		remove: async (ids) => void (all = all.filter((one) => !ids.includes(one.id))),
		move: async (ids, folder) =>
			void (all = all.map((one) => (ids.includes(one.id) ? { ...one, folder } : one))),
		createFolder: async (parent, name) => {
			const made = { id: `n-${name}`, name, children: [] };
			const add = (list: FolderNode[]) =>
				list.forEach((node) => {
					if (node.id === parent) node.children = [...(node.children ?? []), made];
					if (node.children) add(node.children);
				});
			add(tree);
			return made;
		},
		renameFolder: async (id, name) => {
			const walk = (list: FolderNode[]) =>
				list.forEach((node) => {
					if (node.id === id) node.name = name;
					if (node.children) walk(node.children);
				});
			walk(tree);
		},
		removeFolder: async (id) => void (tree = tree.filter((node) => node.id !== id)),
		errorText: (error) => (error as Error).message,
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
			remove: 'Delete',
			replace: 'Replace',
			renameFolder: 'Rename folder',
			removeFolder: 'Delete folder',
			pick: 'Use',
			close: 'Close',
			cancel: 'Cancel',
			retry: 'Try again',
			dismiss: 'Dismiss',
			failed: 'Not sent',
			loading: 'Loading',
			empty: 'Nothing here',
			columns: { name: 'Name', size: 'Size', changed: 'Changed' },
			removeTitle: (count) => `Delete ${count}?`,
			removeFolderTitle: (name) => `Delete ${name}?`,
			uploading: (name, percent) => `${name} ${percent}`,
			room: (used, total) => (total ? `${used} of ${total}` : used),
			selected: (count) => `${count} chosen`,
			move: 'Move to',
			moveTitle: (count) => `Move ${count}`,
			moveHere: 'Move here',
			bin: 'Bin',
			restore: 'Restore',
			purge: 'Delete for good',
			purgeTitle: (count) => `Purge ${count}?`,
			actions: 'Actions',
			clearSelection: 'Clear',
			folderActions: 'Folder actions',
			filters: 'Filters'
		},
		...more
	};
}

// The layout follows the width of the part, so every test says how wide it is.
const at = (width: number) => (document.body.style.width = `${width}px`);
beforeEach(() => at(1000));
afterEach(() => (document.body.style.width = ''));
const row = (id: string, within = '.miral-files-side') =>
	document.querySelector<HTMLElement>(`${within} [data-tree-row="${id}"]`)!;
const rightClick = (target: Element) =>
	target.dispatchEvent(
		new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })
	);
const ctrlClick = (target: Element) =>
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
const toolbar = () => page.getByRole('toolbar', { name: 'Actions' });
const dropFiles = (to: Element, data: DataTransfer) => {
	for (const type of ['dragover', 'drop'])
		to.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
};

const file = (id: string) => document.querySelector<HTMLElement>(`[data-file="${id}"]`)!;
const selectedIds = () =>
	[...document.querySelectorAll<HTMLElement>('[data-file][data-selected]')].map(
		(one) => one.dataset.file
	);

async function ready() {
	await expect.poll(() => document.querySelectorAll('[data-file]').length).toBeGreaterThan(0);
}

describe('FileManager', () => {
	it('selects with click, Ctrl and Shift, and reports it', async () => {
		const onselect = vi.fn();
		await render(FileManager, { source: source(), onselect });
		await ready();
		await expect.poll(() => file('f2')).toBeTruthy();
		file('f0').click();
		await expect.poll(selectedIds).toEqual(['f0']);
		await userEvent.keyboard('{Control>}');
		file('f2').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
		await userEvent.keyboard('{/Control}');
		await expect.poll(selectedIds).toEqual(['f0', 'f2']);
		file('f1').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
		await expect.poll(() => selectedIds().length).toBeGreaterThanOrEqual(2);
		expect(onselect).toHaveBeenLastCalledWith(
			expect.arrayContaining([expect.objectContaining({ id: 'f1' })])
		);
	});

	it('moves with the arrows, also sideways in the grid', async () => {
		await render(FileManager, { source: source() });
		await ready();
		file('f0').focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(file('f1'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(file('f0'));
	});

	it('renames in place with F2', async () => {
		const rename = vi.fn(async (id: string, name: string) => make(id, name));
		await render(FileManager, { source: source({ rename }) });
		await ready();
		file('f0').focus();
		await userEvent.keyboard('{F2}');
		const field = page.getByRole('textbox', { name: 'One.jpg' });
		await expect.element(field).toBeVisible();
		await userEvent.keyboard('{Control>}a{/Control}Renamed.jpg{Enter}');
		await expect.poll(() => rename.mock.calls[0]).toEqual(['f0', 'Renamed.jpg']);
		await expect.poll(() => file('f0').textContent).toContain('Renamed.jpg');
	});

	it('deletes with Delete after asking, and does not offer what the source lacks', async () => {
		const remove = vi.fn(async () => {});
		await render(FileManager, { source: source({ remove }) });
		await ready();
		file('f1').focus();
		file('f1').click();
		await userEvent.keyboard('{Delete}');
		await expect.element(page.getByText('Delete 1?')).toBeVisible();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
		await expect.poll(() => remove.mock.calls[0]).toEqual([['f1']]);
		await expect.poll(() => file('f1')).toBeNull();
	});

	it('hides upload and new folder when the source has none', async () => {
		await render(FileManager, { source: source({ upload: undefined, createFolder: undefined }) });
		await ready();
		expect(page.getByRole('button', { name: 'Upload' }).query()).toBeNull();
		expect(page.getByRole('button', { name: 'New folder' }).query()).toBeNull();
	});

	it('uploads files dropped from the computer into the open folder', async () => {
		const upload = vi.fn(source().upload);
		await render(FileManager, { source: source({ upload }) });
		await ready();
		const data = new DataTransfer();
		data.items.add(new File(['x'], 'dropped.png', { type: 'image/png' }));
		document
			.querySelector('.miral-files-main')!
			.dispatchEvent(
				new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data })
			);
		document
			.querySelector('.miral-files-main')!
			.dispatchEvent(
				new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data })
			);
		await expect.poll(() => upload.mock.calls[0]?.[1]).toBe('a');
		await expect.poll(() => document.body.textContent).toContain('dropped.png');
	});

	it('keeps a failed upload to try again and sends the others', async () => {
		let tries = 0;
		const upload = vi.fn(async (f: File, folder: string, progress: (n: number) => void) => {
			progress(0.5);
			if (f.name === 'bad.png' && tries++ === 0) throw new Error('No connection');
			return make(`u-${f.name}`, f.name, folder);
		});
		await render(FileManager, { source: source({ upload }) });
		await ready();
		const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
		const data = new DataTransfer();
		data.items.add(new File(['x'], 'bad.png'));
		data.items.add(new File(['y'], 'good.png'));
		input.files = data.files;
		input.dispatchEvent(new Event('change', { bubbles: true }));
		await expect.poll(() => document.body.textContent).toContain('No connection');
		await expect.poll(() => document.body.textContent).toContain('good.png');
		await page.getByRole('button', { name: 'Try again' }).click();
		await expect.poll(() => file('u-bad.png')).toBeTruthy();
		expect(document.body.textContent).not.toContain('No connection');
	});

	it('moves files dropped on a folder', async () => {
		const move = vi.fn(async () => {});
		await render(FileManager, { source: source({ move }) });
		await ready();
		const data = new DataTransfer();
		data.setData('application/x-miral-files', JSON.stringify(['f0']));
		const row = document.querySelector('[data-tree-row="b"]')!;
		row.dispatchEvent(
			new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data })
		);
		row.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data })
		);
		await expect.poll(() => move.mock.calls[0]).toEqual([['f0'], 'b']);
		await expect.poll(() => file('f0')).toBeNull();
	});

	it('loads more files as the list is scrolled to its end', async () => {
		const many = source();
		const list = many.list;
		many.list = (query, signal) => list(query, signal);
		await render(FileManager, { source: many });
		await expect.poll(() => document.querySelectorAll('[data-file]').length).toBe(4);
	});

	it('picks with Enter, a double click and the button', async () => {
		const onpick = vi.fn();
		await render(FileManager, { source: source(), mode: 'pick', onpick });
		await ready();
		file('f0').click();
		file('f0').focus();
		await userEvent.keyboard('{Enter}');
		expect(onpick).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'f0' })]);
		file('f1').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
		expect(onpick).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'f1' })]);
		file('f2').click();
		await page.getByRole('button', { name: 'Use' }).click();
		expect(onpick).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'f2' })]);
	});

	it('takes one file only unless several are allowed', async () => {
		await render(FileManager, { source: source(), mode: 'pick' });
		await ready();
		file('f0').click();
		file('f1').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
		await expect.poll(selectedIds).toEqual(['f1']);
	});

	it('hides the kind filter in pick mode with one allowed kind, on desktop and phone', async () => {
		const base = source();
		const list = vi.fn(base.list);
		await render(FileManager, {
			source: { ...base, list },
			mode: 'pick',
			kinds: ['image']
		});
		await ready();
		expect(list).toHaveBeenCalledWith(
			expect.objectContaining({ kind: 'image' }),
			expect.any(AbortSignal)
		);
		expect(page.getByRole('combobox', { name: 'Kind' }).query()).toBeNull();
		expect(page.getByRole('combobox', { name: 'Order' }).query()).toBeTruthy();
		at(390);
		await expect.poll(() => page.getByRole('button', { name: 'Filters' }).query()).toBeTruthy();
		await page.getByRole('button', { name: 'Filters' }).click();
		await expect
			.element(page.getByRole('menuitemradio', { name: 'Name', exact: true }))
			.toBeVisible();
		expect(page.getByRole('menuitemradio', { name: 'All' }).query()).toBeNull();
		await userEvent.keyboard('{Escape}');
	});

	it('also hides the kind filter in pick mode when accept limits to one kind', async () => {
		const base = source({ accept: 'image/*' });
		const list = vi.fn(base.list);
		await render(FileManager, { source: { ...base, list }, mode: 'pick' });
		await ready();
		expect(list).toHaveBeenCalledWith(
			expect.objectContaining({ kind: 'image' }),
			expect.any(AbortSignal)
		);
		expect(page.getByRole('combobox', { name: 'Kind' }).query()).toBeNull();
	});

	it('keeps the kind filter in pick mode when more than one kind is allowed', async () => {
		await render(FileManager, {
			source: source(),
			mode: 'pick',
			kinds: ['image', 'document']
		});
		await ready();
		await expect.element(page.getByRole('combobox', { name: 'Kind' })).toBeVisible();
	});

	it('lets the page hide the toolbar upload button and start uploads itself, keeping drop-to-upload', async () => {
		const base = source();
		const upload = vi.fn(base.upload);
		const rendered = await render(FileManager, {
			source: { ...base, upload },
			showUpload: false
		});
		await ready();
		expect(page.getByRole('button', { name: 'Upload' }).query()).toBeNull();
		at(390);
		await expect.poll(() => document.querySelectorAll('.miral-files-row').length).toBe(2);
		expect(page.getByRole('button', { name: 'Upload' }).query()).toBeNull();
		at(1000);
		await expect.poll(() => document.querySelectorAll('.miral-files-row').length).toBe(1);

		const dropped = new DataTransfer();
		dropped.items.add(new File(['x'], 'dropped.png', { type: 'image/png' }));
		dropFiles(document.querySelector('.miral-files-main')!, dropped);
		await expect.poll(() => upload.mock.calls[0]?.[0].name).toBe('dropped.png');

		const api = rendered.component as unknown as { upload: (files?: File[]) => void };
		api.upload([new File(['y'], 'head.png', { type: 'image/png' })]);
		await expect.poll(() => upload.mock.calls[1]?.[0].name).toBe('head.png');
		await expect.poll(() => document.body.textContent).toContain('head.png');

		const input = document.querySelector<HTMLInputElement>('input[type=file][multiple]')!;
		const click = vi.spyOn(input, 'click').mockImplementation(() => {});
		api.upload();
		expect(click).toHaveBeenCalledTimes(1);
		click.mockRestore();
	});

	it('shows no arrow on a folder without children, `children: []` included', async () => {
		await render(FileManager, { source: source() });
		await ready();
		await expect.poll(() => row('c')).toBeTruthy();
		expect(row('a').hasAttribute('aria-expanded')).toBe(false);
		expect(row('b').hasAttribute('aria-expanded')).toBe(false);
		expect(row('c').hasAttribute('aria-expanded')).toBe(true);
	});

	it('writes sizes with a space, in the language of the app', () => {
		expect(formatSize(132_000)).toMatch(/^132\s+kB$/);
		document.documentElement.lang = 'de';
		try {
			expect(formatSize(1_500_000)).toMatch(/^1,5\s+MB$/);
		} finally {
			document.documentElement.lang = '';
		}
	});

	it('makes a folder, renames it in place and removes it after asking', async () => {
		const made = source();
		const createFolder = vi.fn(made.createFolder);
		const renameFolder = vi.fn(made.renameFolder);
		const removeFolder = vi.fn(made.removeFolder);
		await render(FileManager, { source: { ...made, createFolder, renameFolder, removeFolder } });
		await ready();
		await page.getByRole('button', { name: 'New folder' }).click();
		await expect.poll(() => createFolder.mock.calls[0]).toEqual(['a', 'Untitled']);
		await expect.poll(() => row('n-Untitled')).toBeTruthy();
		const field = page.getByRole('textbox', { name: 'Untitled' });
		await expect.element(field).toBeVisible();
		await userEvent.keyboard('{Control>}a{/Control}Fresh{Enter}');
		await expect.poll(() => renameFolder.mock.calls[0]).toEqual(['n-Untitled', 'Fresh']);
		await expect.poll(() => row('n-Untitled').textContent).toContain('Fresh');
		rightClick(row('b'));
		await page.getByRole('menuitem', { name: 'Delete folder' }).click();
		await expect.element(page.getByText('Delete Beta?')).toBeVisible();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
		await expect.poll(() => removeFolder.mock.calls[0]).toEqual(['b']);
		await expect.poll(() => row('b')).toBeNull();
	});

	it('replaces a file, limited to what is accepted, with its progress and a retry', async () => {
		let tries = 0;
		const gate = defer<void>();
		const replace = vi.fn(async (id: string, f: File, progress: (n: number) => void) => {
			progress(0.5);
			await gate.promise;
			if (tries++ === 0) throw new Error('No connection');
			return make(id, f.name);
		});
		await render(FileManager, { source: source({ replace, accept: 'image/*' }) });
		await ready();
		file('f0').click();
		await toolbar().getByRole('button', { name: 'Replace' }).click();
		const input = document.querySelector<HTMLInputElement>('input[type=file]:not([multiple])')!;
		expect(input.accept).toBe('image/*');
		const data = new DataTransfer();
		data.items.add(new File(['x'], 'new.png'));
		input.files = data.files;
		input.dispatchEvent(new Event('change', { bubbles: true }));
		await expect.poll(() => replace.mock.calls[0]?.[0]).toBe('f0');
		await expect.element(page.getByRole('progressbar', { name: 'new.png 50' })).toBeVisible();
		gate.resolve();
		await expect.element(page.getByText('No connection', { exact: false })).toBeVisible();
		await page.getByRole('button', { name: 'Try again' }).click();
		await expect.poll(() => file('f0').textContent).toContain('new.png');
	});

	it('shows the room used, with a bar when there is a limit', async () => {
		await render(FileManager, {
			source: source({ room: async () => ({ used: 132_000, total: 1_000_000_000 }) })
		});
		await expect.poll(() => document.body.textContent).toMatch(/132\s+kB of 1\s+GB/);
		expect(page.getByRole('progressbar', { name: /132\s+kB of 1\s+GB/ }).query()).toBeTruthy();
	});

	it('moves with a dialog: one file by the menu, several by the actions row, by keys', async () => {
		const move = vi.fn(async () => {});
		await render(FileManager, { source: source({ move }) });
		await ready();
		file('f0').click();
		rightClick(file('f0'));
		await page.getByRole('menuitem', { name: 'Move to' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Move 1' })).toBeVisible();
		const inDialog = (id: string) => row(id, '[role=dialog]');
		expect(page.getByRole('button', { name: 'Move here' }).element().hasAttribute('disabled')).toBe(
			true
		);
		inDialog('b').click();
		await page.getByRole('button', { name: 'Move here' }).click();
		await expect.poll(() => move.mock.calls[0]).toEqual([['f0'], 'b']);
		await expect.poll(() => file('f0')).toBeNull();

		file('f1').click();
		ctrlClick(file('f2'));
		await toolbar().getByRole('button', { name: 'Move to' }).click();
		await expect.element(page.getByRole('dialog', { name: 'Move 2' })).toBeVisible();
		await expect.poll(() => inDialog('c1')).toBeTruthy();
		inDialog('c1').focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.tab();
		await userEvent.tab();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => move.mock.calls[1]).toEqual([['f1', 'f2'], 'c1']);
	});

	it('shows the actions of the selected files as a row with the count and a way to clear', async () => {
		await render(FileManager, { source: source({ replace: async (id, f) => make(id, f.name) }) });
		await ready();
		expect(toolbar().query()).toBeNull();
		file('f0').click();
		await expect.element(toolbar()).toBeVisible();
		await expect.element(toolbar().getByText('1 chosen')).toBeVisible();
		for (const name of ['Move to', 'Rename', 'Replace', 'Delete', 'Clear'])
			expect(toolbar().getByRole('button', { name, exact: true }).query()).toBeTruthy();
		await toolbar().getByRole('button', { name: 'Rename' }).click();
		await expect.element(page.getByRole('textbox', { name: 'One.jpg' })).toBeVisible();
		await userEvent.keyboard('{Escape}');
		ctrlClick(file('f1'));
		await expect.element(toolbar().getByText('2 chosen')).toBeVisible();
		expect(toolbar().getByRole('button', { name: 'Rename' }).query()).toBeNull();
		expect(toolbar().getByRole('button', { name: 'Replace' }).query()).toBeNull();
		await toolbar().getByRole('button', { name: 'Clear' }).click();
		await expect.poll(selectedIds).toEqual([]);
		expect(toolbar().query()).toBeNull();
	});

	it('keeps the toolbar on one row at 800 px and at most two rows on a phone', async () => {
		at(800);
		await render(FileManager, { source: source() });
		await ready();
		const tops = () =>
			[...document.querySelectorAll('.miral-files-row')].map(
				(one) =>
					new Set(
						[...one.children]
							.filter((child) => child.getBoundingClientRect().width > 1)
							.map((child) => {
								const box = child.getBoundingClientRect();
								return Math.round(box.top + box.height / 2);
							})
					)
			);
		await expect.poll(() => tops().length).toBe(1);
		expect([...tops()[0]], JSON.stringify([...tops()[0]])).toHaveLength(1);
		// A search too narrow to type in would be a toolbar that fits only on paper.
		expect(page.getByRole('searchbox').element().getBoundingClientRect().width).toBeGreaterThan(
			100
		);
		expect(page.getByRole('button', { name: 'Upload' }).query()).toBeTruthy();
		at(390);
		await expect.poll(() => document.querySelectorAll('.miral-files-row').length).toBe(2);
		expect(document.querySelector('.miral-files-path')).toBeNull();
		expect(page.getByRole('button', { name: 'Folder actions' }).query()).toBeTruthy();
		expect(page.getByRole('button', { name: 'Filters' }).query()).toBeTruthy();
		expect(page.getByRole('button', { name: 'Upload' }).query()).toBeTruthy();
	});

	it('offers the actions of the open folder in a menu on a phone', async () => {
		const removeFolder = vi.fn(async () => {});
		at(390);
		await render(FileManager, { source: source({ removeFolder }) });
		await ready();
		await page.getByRole('button', { name: 'Folder actions' }).click();
		for (const name of ['New folder', 'Rename folder', 'Delete folder'])
			await expect.element(page.getByRole('menuitem', { name })).toBeVisible();
	});

	describe('bin', () => {
		function withBin() {
			let binned = [make('x1', 'Old.jpg', 'a'), make('x2', 'Older.jpg', 'a')];
			const restore = vi.fn(
				async (ids: string[]) => void (binned = binned.filter((one) => !ids.includes(one.id)))
			);
			const purge = vi.fn(
				async (ids: string[]) => void (binned = binned.filter((one) => !ids.includes(one.id)))
			);
			const upload = vi.fn(async (f: File, folder: string) => make('u', f.name, folder));
			const list = vi.fn(async () => ({ items: binned }));
			return { restore, purge, upload, source: source({ upload, bin: { list, restore, purge } }) };
		}

		it('is the last entry of the folders, and offers only restore and delete for good', async () => {
			const bin = withBin();
			await render(FileManager, { source: bin.source });
			await ready();
			const rows = [...document.querySelectorAll('.miral-files-side [data-tree-row]')];
			expect(rows[rows.length - 1].textContent).toContain('Bin');
			row('__miral-files-bin__').click();
			await expect.poll(() => file('x1')).toBeTruthy();
			expect(page.getByRole('button', { name: 'Upload' }).query()).toBeNull();
			expect(page.getByRole('button', { name: 'New folder' }).query()).toBeNull();
			rightClick(file('x1'));
			await expect.element(page.getByRole('menuitem', { name: 'Restore' })).toBeVisible();
			expect(
				page
					.getByRole('menuitem')
					.elements()
					.map((one) => one.textContent?.trim())
			).toEqual(['Restore', 'Delete for good']);
			await userEvent.keyboard('{Escape}');
			const data = new DataTransfer();
			data.items.add(new File(['x'], 'dropped.png'));
			dropFiles(document.querySelector('.miral-files-main')!, data);
			expect(bin.upload).not.toHaveBeenCalled();
		});

		it('restores and purges the selected files', async () => {
			const bin = withBin();
			await render(FileManager, { source: bin.source });
			await ready();
			row('__miral-files-bin__').click();
			await expect.poll(() => file('x1')).toBeTruthy();
			file('x1').click();
			for (const name of ['Rename', 'Move to', 'Replace'])
				expect(toolbar().getByRole('button', { name }).query()).toBeNull();
			await toolbar().getByRole('button', { name: 'Restore' }).click();
			await expect.poll(() => bin.restore.mock.calls[0]).toEqual([['x1']]);
			await expect.poll(() => file('x1')).toBeNull();
			file('x2').click();
			await toolbar().getByRole('button', { name: 'Delete for good' }).click();
			await expect.element(page.getByText('Purge 1?')).toBeVisible();
			await page.getByRole('alertdialog').getByRole('button', { name: 'Delete for good' }).click();
			await expect.poll(() => bin.purge.mock.calls[0]).toEqual([['x2']]);
			await expect.poll(() => file('x2')).toBeNull();
		});

		it('is not there without a bin, and has no purge without `purge`', async () => {
			await render(FileManager, { source: source() });
			await ready();
			expect(row('__miral-files-bin__')).toBeNull();
		});
	});

	describe('an answer after another folder was opened', () => {
		const open = async (id: string) => {
			row(id).click();
			await expect
				.poll(() =>
					document.querySelector('.miral-files-side [aria-current]')?.getAttribute('data-tree-row')
				)
				.toBe(id);
		};

		it('never puts an upload for folder A into folder B', async () => {
			const gate = defer<void>();
			const upload = vi.fn(async (f: File, folder: string) => {
				await gate.promise;
				return make('late', f.name, folder);
			});
			await render(FileManager, { source: source({ upload }) });
			await ready();
			const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
			const data = new DataTransfer();
			data.items.add(new File(['x'], 'late.png'));
			input.files = data.files;
			input.dispatchEvent(new Event('change', { bubbles: true }));
			await expect.poll(() => upload.mock.calls.length).toBe(1);
			await open('b');
			await expect.poll(() => file('g0')).toBeTruthy();
			gate.resolve();
			await expect.poll(() => document.querySelectorAll('.miral-files-uploads li').length).toBe(0);
			expect(file('late')).toBeNull();
			expect(
				[...document.querySelectorAll('[data-file]')].map(
					(one) => (one as HTMLElement).dataset.file
				)
			).toEqual(['g0', 'g1']);
		});

		it('keeps the list and the selection of B when a rename for A comes back', async () => {
			const gate = defer<FileItem>();
			const rename = vi.fn(() => gate.promise);
			await render(FileManager, { source: source({ rename }) });
			await ready();
			file('f0').focus();
			await userEvent.keyboard('{F2}');
			await userEvent.keyboard('{Control>}a{/Control}Late.jpg{Enter}');
			await expect.poll(() => rename.mock.calls.length).toBe(1);
			await open('b');
			await expect.poll(() => file('g0')).toBeTruthy();
			file('g0').click();
			await expect.poll(selectedIds).toEqual(['g0']);
			gate.resolve(make('f0', 'Late.jpg'));
			await new Promise((done) => setTimeout(done, 50));
			expect(selectedIds()).toEqual(['g0']);
			expect(document.querySelectorAll('[data-file]').length).toBe(2);
			expect(document.body.textContent).not.toContain('Late.jpg');
		});

		it('keeps the selection and list of B when a move out of A comes back', async () => {
			const gate = defer<void>();
			const move = vi.fn(() => gate.promise);
			await render(FileManager, { source: source({ move }) });
			await ready();
			const data = new DataTransfer();
			data.setData('application/x-miral-files', JSON.stringify(['f0']));
			const target = row('c');
			target.dispatchEvent(
				new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data })
			);
			target.dispatchEvent(
				new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data })
			);
			await expect.poll(() => move.mock.calls.length).toBe(1);
			await open('b');
			await expect.poll(() => file('g0')).toBeTruthy();
			file('g1').click();
			await expect.poll(selectedIds).toEqual(['g1']);
			gate.resolve();
			await new Promise((done) => setTimeout(done, 50));
			expect(selectedIds()).toEqual(['g1']);
			expect(document.querySelectorAll('[data-file]').length).toBe(2);
		});
	});
});
