import { BIN } from './file-folders';
import type {
	FileItem,
	FileKind,
	FilePage,
	FileRoom,
	FileSort,
	FileSource,
	FolderNode
} from './file-types';
import { Uploads } from './file-uploads.svelte';

/** Holds loaded folders, paginated files, storage room, uploads and mutations for a FileManager. */
export class FileStore {
	items = $state.raw<FileItem[]>([]);
	next = $state<string>();
	loaded = $state(false);
	loading = $state(false);
	tree = $state.raw<FolderNode[]>([]);
	room = $state.raw<FileRoom>();
	problem = $state('');
	readonly uploads: Uploads;

	#stop: AbortController | undefined;
	readonly #source: () => FileSource;
	readonly #place: () => string;
	readonly #onGone: (ids: string[]) => void;

	constructor(source: () => FileSource, place: () => string, onGone: (ids: string[]) => void) {
		this.#source = source;
		this.#place = place;
		this.#onGone = onGone;
		// An answer changes only the files it names, by id, and a new file only the folder it went to.
		this.uploads = new Uploads(
			(one, progress) =>
				one.replaces
					? this.#source().replace?.(one.replaces, one.file, progress)
					: this.#source().upload?.(one.file, one.folder, progress),
			(item, one) => {
				if (one.replaces) this.#replaceItem(item);
				else if (this.#place() === one.folder) this.#prependItem(item);
				this.loadRoom();
			},
			(error) => this.#source().errorText(error)
		);
	}

	fail = (error: unknown) => (this.problem = this.#source().errorText(error));

	async guard<T>(work: Promise<T>): Promise<T | undefined> {
		const at = this.#place();
		this.problem = '';
		try {
			return await work;
		} catch (error) {
			if (at === this.#place()) this.fail(error);
		}
	}

	succeeded(work: Promise<unknown>) {
		return this.guard(work.then(() => true)).then((done) => done === true);
	}

	async loadFolders(): Promise<FolderNode[] | undefined> {
		const nodes = await this.guard(this.#source().folders());
		if (nodes) this.tree = nodes;
		return nodes;
	}

	loadRoom() {
		const room = this.#source().room;
		if (room) void this.guard(room()).then((now) => (this.room = now));
	}

	loadPage(
		query: { folder: string; inBin: boolean; q: string; kind?: FileKind; sort: FileSort },
		cursor?: string
	) {
		const params = {
			q: query.q.trim() || undefined,
			kind: query.kind,
			sort: query.sort,
			cursor
		};
		return this.fetch(
			(nextCursor, signal) =>
				query.inBin
					? this.#source().bin!.list({ ...params, cursor: nextCursor }, signal)
					: this.#source().list({ folder: query.folder, ...params, cursor: nextCursor }, signal),
			cursor
		);
	}

	async fetch(
		load: (cursor: string | undefined, signal: AbortSignal) => Promise<FilePage>,
		cursor?: string
	) {
		this.#stop?.abort();
		const mine = (this.#stop = new AbortController());
		this.loading = true;
		try {
			const page = await load(cursor, mine.signal);
			if (mine.signal.aborted) return;
			this.items = cursor ? [...this.items, ...page.items] : page.items;
			this.next = page.next;
			this.problem = '';
			this.loaded = true;
		} catch (error) {
			if (mine.signal.aborted) return;
			if (!cursor) this.items = [];
			this.next = undefined;
			this.fail(error);
		} finally {
			if (!mine.signal.aborted) this.loading = false;
		}
	}

	abort() {
		this.#stop?.abort();
	}

	more(onMore: (cursor: string) => void) {
		return (node: HTMLElement) => {
			const watch = new IntersectionObserver((entries) => {
				if (entries[0]?.isIntersecting && this.next && !this.loading) onMore(this.next);
			});
			watch.observe(node);
			return () => watch.disconnect();
		};
	}

	send(files: File[], target: string) {
		if (this.#source().upload && target && target !== BIN) this.uploads.add(files, target);
	}

	async rename(item: FileItem, name: string) {
		const now = await this.guard(this.#source().rename!(item.id, name));
		if (now) this.#replaceItem(now);
	}

	async remove(ids: string[]) {
		if (!(await this.succeeded(this.#source().remove!(ids)))) return;
		this.#removeItems(ids);
		this.loadRoom();
	}

	async restore(ids: string[]) {
		if (await this.succeeded(this.#source().bin!.restore(ids))) this.#removeItems(ids);
	}

	async purge(ids: string[]) {
		if (!(await this.succeeded(this.#source().bin!.purge!(ids)))) return;
		this.#removeItems(ids);
		this.loadRoom();
	}

	async moveTo(ids: string[], target: string, currentFolder: string) {
		const move = this.#source().move;
		if (target === currentFolder || !move) return;
		if (await this.succeeded(move(ids, target))) this.#removeItems(ids);
	}

	#prependItem(item: FileItem) {
		if (!this.items.some((now) => now.id === item.id)) this.items = [item, ...this.items];
	}

	#replaceItem(item: FileItem) {
		this.items = this.items.map((now) => (now.id === item.id ? item : now));
	}

	#removeItems(ids: string[]) {
		this.items = this.items.filter((one) => !ids.includes(one.id));
		this.#onGone(ids);
	}
}
