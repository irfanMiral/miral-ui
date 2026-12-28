export type FileKind = 'image' | 'document' | 'video' | 'audio' | 'archive' | 'other';
export type FileSort = 'name' | '-name' | 'changed' | '-changed' | 'size' | '-size';

/** A file, picture or document in a folder. */
export interface FileItem {
	id: string;
	name: string;
	kind: FileKind;
	/** Its address, which is what a picture field keeps. */
	src: string;
	/** The address of a small picture to show in the list. */
	small?: string;
	/** Bytes. */
	size: number;
	/** An ISO date and time. */
	changed: string;
	width?: number;
	height?: number;
	folder: string;
}

export interface FolderNode {
	id: string;
	name: string;
	/** Left out for a folder the source loads no further, an empty list for an empty folder. */
	children?: FolderNode[];
}

export interface FileQuery {
	folder: string;
	/** What was typed in the search; left out for nothing. */
	q?: string;
	kind?: FileKind;
	sort?: FileSort;
	/** The `next` of the page before. */
	cursor?: string;
}

export interface FilePage {
	items: FileItem[];
	/** Asks for the page after this one; left out at the end. */
	next?: string;
}

export interface FileRoom {
	/** Bytes. */
	used: number;
	/** Bytes; left out when there is no limit. */
	total?: number;
}

/** What a bin is asked for: as a folder, without the folder. */
export type BinQuery = Omit<FileQuery, 'folder'>;

/** Deleted files that can come back. Left out of the source, there is no bin. */
export interface FileBin {
	list: (query: BinQuery, signal: AbortSignal) => Promise<FilePage>;
	restore: (ids: string[]) => Promise<void>;
	/** Removes for good. Left out, files can only be restored. */
	purge?: (ids: string[]) => Promise<void>;
}

/** Where a file manager finds files. Every action the source leaves out is not shown. */
export interface FileSource {
	folders: () => Promise<FolderNode[]>;
	list: (query: FileQuery, signal: AbortSignal) => Promise<FilePage>;
	/** `progress` takes how far it is, 0 to 1. Throwing marks this file as failed, and it can be tried again. */
	upload?: (file: File, folder: string, progress: (done: number) => void) => Promise<FileItem>;
	rename?: (id: string, name: string) => Promise<FileItem>;
	move?: (ids: string[], folder: string) => Promise<void>;
	remove?: (ids: string[]) => Promise<void>;
	/** Puts new content in the place of a file, keeping its address. */
	replace?: (id: string, file: File, progress: (done: number) => void) => Promise<FileItem>;
	createFolder?: (parent: string, name: string) => Promise<FolderNode>;
	renameFolder?: (id: string, name: string) => Promise<void>;
	removeFolder?: (id: string) => Promise<void>;
	room?: () => Promise<FileRoom>;
	/** The last entry under the folders: restore, and remove for good when `purge` is given. */
	bin?: FileBin;
	/** Turns whatever the source threw into words for the person. */
	errorText: (error: unknown) => string;
	/** Accepted types for an upload, as in the `accept` attribute. */
	accept?: string;
	labels: FileLabels;
}

export interface FileLabels {
	/** Names the manager and its list. */
	files: string;
	folders: string;
	/** Names the path above the files. */
	path: string;
	search: string;
	kind: string;
	/** The first entry of the kind choice, like "All files". */
	allKinds: string;
	kinds: Record<FileKind, string>;
	sort: string;
	sorts: Record<FileSort, string>;
	view: string;
	grid: string;
	list: string;
	upload: string;
	newFolder: string;
	/** The name a new folder starts with. */
	newFolderName: string;
	open: string;
	rename: string;
	remove: string;
	replace: string;
	renameFolder: string;
	removeFolder: string;
	/** Names the dialog and the entry that move files to another folder. */
	move: string;
	moveTitle: (count: number) => string;
	/** The button of the move dialog. */
	moveHere: string;
	/** The last entry of the folders. */
	bin: string;
	restore: string;
	/** Removes from the bin for good. */
	purge: string;
	purgeTitle: (count: number) => string;
	/** Names the row of actions for the selected files. */
	actions: string;
	/** Takes back the selection. */
	clearSelection: string;
	/** Names the menu of the open folder's actions on a phone. */
	folderActions: string;
	/** Names the button for kind, order and view on a phone. */
	filters: string;
	/** The button that takes the selected files in `pick` mode. */
	pick: string;
	close: string;
	cancel: string;
	retry: string;
	dismiss: string;
	failed: string;
	loading: string;
	empty: string;
	/** The column heads of the list view. */
	columns: { name: string; size: string; changed: string };
	removeTitle: (count: number) => string;
	removeFolderTitle: (name: string) => string;
	/** What an upload that is going on says, like "report.pdf, 40%". */
	uploading: (name: string, percent: number) => string;
	/** "3 of 10 GB used"; `total` is left out when there is no limit. */
	room: (used: string, total?: string) => string;
	selected: (count: number) => string;
}
