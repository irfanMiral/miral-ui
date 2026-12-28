import type { FileItem, FileKind, FileLabels, FileSource, FolderNode } from '../lib';

const labels: FileLabels = {
	files: 'Files',
	folders: 'Folders',
	path: 'Folder path',
	search: 'Search files',
	kind: 'Kind',
	allKinds: 'All files',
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
		name: 'Name, A to Z',
		'-name': 'Name, Z to A',
		'-changed': 'Newest first',
		changed: 'Oldest first',
		'-size': 'Largest first',
		size: 'Smallest first'
	},
	view: 'View',
	grid: 'Grid',
	list: 'List',
	upload: 'Upload',
	newFolder: 'New folder',
	newFolderName: 'New folder',
	open: 'Open',
	rename: 'Rename',
	remove: 'Delete',
	replace: 'Replace file',
	renameFolder: 'Rename folder',
	removeFolder: 'Delete folder',
	move: 'Move to',
	moveTitle: (count) => (count === 1 ? 'Move this file to' : `Move ${count} files to`),
	moveHere: 'Move here',
	bin: 'Bin',
	restore: 'Restore',
	purge: 'Delete for good',
	purgeTitle: (count) =>
		count === 1 ? 'Delete this file for good?' : `Delete ${count} files for good?`,
	actions: 'Actions for the selected files',
	clearSelection: 'Clear selection',
	folderActions: 'Folder actions',
	filters: 'Kind, order and view',
	pick: 'Use selected',
	close: 'Close',
	cancel: 'Cancel',
	retry: 'Try again',
	dismiss: 'Dismiss',
	failed: 'Not sent',
	loading: 'Loading',
	empty: 'No files here',
	columns: { name: 'Name', size: 'Size', changed: 'Changed' },
	removeTitle: (count) => (count === 1 ? 'Delete this file?' : `Delete ${count} files?`),
	removeFolderTitle: (name) => `Delete the folder ${name} and what is in it?`,
	uploading: (name, percent) => `${name}, ${percent}%`,
	room: (used, total) => (total ? `${used} of ${total} used` : `${used} used`),
	selected: (count) => `${count} selected`
};

const PALETTE = ['#7c9cbf', '#c98f7a', '#8fb08a', '#b79bc9', '#d1b36a', '#7fb5b0'];
const picture = (name: string, n: number) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="${PALETTE[n % PALETTE.length]}"/><circle cx="${20 + (n % 5) * 10}" cy="24" r="10" fill="#f4f1ea" opacity=".8"/><title>${name}</title></svg>`
	)}`;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const day = (back: number) => new Date(Date.UTC(2026, 11, 20) - back * 864e5).toISOString();

function seed(): FileItem[] {
	const out: FileItem[] = [];
	const add = (folder: string, name: string, kind: FileKind, size: number, n: number) =>
		out.push({
			id: `f${out.length + 1}`,
			name,
			kind,
			src: kind === 'image' ? picture(name, n) : `/demo/${name}`,
			size,
			changed: day(n),
			width: kind === 'image' ? 800 : undefined,
			height: kind === 'image' ? 600 : undefined,
			folder
		});
	const things = ['Teapot', 'Mug', 'Kettle', 'Bowl', 'Scarf', 'Lamp', 'Basket', 'Candle'];
	for (let n = 0; n < 40; n++)
		add(
			'products',
			`${things[n % things.length]} ${Math.floor(n / things.length) + 1}.jpg`,
			'image',
			90e3 + n * 7e3,
			n
		);
	for (let n = 0; n < 8; n++)
		add('pictures', `Photo ${n + 1}.jpg`, 'image', 210e3 + n * 9e3, n + 2);
	for (let n = 0; n < 5; n++) add('banners', `Banner ${n + 1}.png`, 'image', 340e3, n);
	add('contracts', 'Supplier terms.pdf', 'document', 420e3, 3);
	add('contracts', 'Lease 2026.pdf', 'document', 1.2e6, 9);
	add('documents', 'Price list.xlsx', 'document', 88e3, 2);
	add('documents', 'Catalogue.zip', 'archive', 48e6, 12);
	add('documents', 'Intro.mp4', 'video', 96e6, 20);
	return out;
}

const tree = (): FolderNode[] => [
	{
		id: 'pictures',
		name: 'Pictures',
		children: [
			{ id: 'products', name: 'Products', children: [] },
			{ id: 'banners', name: 'Banners', children: [] }
		]
	},
	{
		id: 'documents',
		name: 'Documents',
		children: [{ id: 'contracts', name: 'Contracts', children: [] }]
	}
];

/** A made-up source in memory. A file whose name has "broken" fails on its first try. */
export function demoFiles(): FileSource {
	let all = seed();
	let binned: FileItem[] = [];
	let folders = tree();
	let next = 1000;
	const failed = new Set<string>();
	const walk = (list: FolderNode[], run: (node: FolderNode, list: FolderNode[]) => void) =>
		list.forEach((node) => {
			run(node, list);
			if (node.children) walk(node.children, run);
		});
	const family = (id: string) => {
		const ids = new Set<string>();
		const grab = (list: FolderNode[], on: boolean) =>
			list.forEach((node) => {
				const now = on || node.id === id;
				if (now) ids.add(node.id);
				if (node.children) grab(node.children, now);
			});
		grab(folders, false);
		return ids;
	};
	const kindOfFile = (type: string): FileKind =>
		type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : 'document';

	return {
		labels,
		accept: 'image/*,.pdf,.zip',
		errorText: (error) => (error as Error).message,
		folders: async () => (await wait(60), structuredClone(folders)),
		async list({ folder, q, kind, sort = 'name', cursor }, signal) {
			await wait(120);
			signal.throwIfAborted();
			const needle = q?.toLowerCase();
			const rows = all
				.filter((one) => one.folder === folder)
				.filter((one) => !kind || one.kind === kind)
				.filter((one) => !needle || one.name.toLowerCase().includes(needle));
			const by = sort.replace('-', '') as 'name' | 'changed' | 'size';
			const sign = sort.startsWith('-') ? -1 : 1;
			rows.sort((a, b) =>
				by === 'name'
					? sign * a.name.localeCompare(b.name, undefined, { numeric: true })
					: sign * (a[by] > b[by] ? 1 : a[by] < b[by] ? -1 : 0)
			);
			const start = Number(cursor ?? 0);
			const end = start + 24;
			return { items: rows.slice(start, end), next: end < rows.length ? String(end) : undefined };
		},
		async upload(file, folder, progress) {
			for (let step = 1; step <= 5; step++) {
				await wait(200);
				progress(step / 5);
				if (step === 3 && file.name.includes('broken') && !failed.has(file.name)) {
					failed.add(file.name);
					throw new Error('The connection was lost.');
				}
			}
			const item: FileItem = {
				id: `f${next++}`,
				name: file.name,
				kind: kindOfFile(file.type),
				src: URL.createObjectURL(file),
				size: file.size,
				changed: new Date().toISOString(),
				folder
			};
			all = [item, ...all];
			return item;
		},
		async rename(id, name) {
			await wait(80);
			all = all.map((one) => (one.id === id ? { ...one, name } : one));
			return all.find((one) => one.id === id)!;
		},
		async move(ids, folder) {
			await wait(80);
			all = all.map((one) => (ids.includes(one.id) ? { ...one, folder } : one));
		},
		async remove(ids) {
			await wait(80);
			binned = [...all.filter((one) => ids.includes(one.id)), ...binned];
			all = all.filter((one) => !ids.includes(one.id));
		},
		bin: {
			async list({ q, kind, sort = 'name' }, signal) {
				await wait(100);
				signal.throwIfAborted();
				const needle = q?.toLowerCase();
				const rows = binned
					.filter((one) => !kind || one.kind === kind)
					.filter((one) => !needle || one.name.toLowerCase().includes(needle));
				const by = sort.replace('-', '') as 'name' | 'changed' | 'size';
				const sign = sort.startsWith('-') ? -1 : 1;
				rows.sort((a, b) =>
					by === 'name' ? sign * a.name.localeCompare(b.name) : sign * (a[by] > b[by] ? 1 : -1)
				);
				return { items: rows };
			},
			async restore(ids) {
				await wait(80);
				all = [...binned.filter((one) => ids.includes(one.id)), ...all];
				binned = binned.filter((one) => !ids.includes(one.id));
			},
			async purge(ids) {
				await wait(80);
				binned = binned.filter((one) => !ids.includes(one.id));
			}
		},
		async replace(id, file) {
			await wait(200);
			all = all.map((one) =>
				one.id === id ? { ...one, size: file.size, changed: new Date().toISOString() } : one
			);
			return all.find((one) => one.id === id)!;
		},
		async createFolder(parent, name) {
			await wait(80);
			const made: FolderNode = { id: `d${next++}`, name, children: [] };
			walk(folders, (node) => {
				if (node.id === parent) node.children = [...(node.children ?? []), made];
			});
			return made;
		},
		async renameFolder(id, name) {
			await wait(80);
			walk(folders, (node) => {
				if (node.id === id) node.name = name;
			});
		},
		async removeFolder(id) {
			await wait(80);
			const gone = family(id);
			all = all.filter((one) => !gone.has(one.folder));
			const drop = (list: FolderNode[]): FolderNode[] =>
				list
					.filter((node) => node.id !== id)
					.map((node) => ({ ...node, children: node.children && drop(node.children) }));
			folders = drop(folders);
		},
		async room() {
			await wait(60);
			return { used: all.reduce((sum, one) => sum + one.size, 0), total: 500e6 };
		}
	};
}
