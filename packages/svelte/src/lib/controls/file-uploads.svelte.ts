import type { FileItem } from './file-types';

export interface Upload {
	id: number;
	file: File;
	folder: string;
	/** Set for a file that takes the place of this one, instead of a new file. */
	replaces?: string;
	/** 0 to 1. */
	done: number;
	state: 'waiting' | 'running' | 'failed';
	problem: string;
}

/** Starts the work for one entry; nothing when the source cannot do it. */
type Run = (one: Upload, progress: (done: number) => void) => Promise<FileItem> | undefined;

/** Sends files a few at a time. One that fails stays in the list to be tried again; the others go on. */
export class Uploads {
	list = $state.raw<Upload[]>([]);
	#next = 1;
	readonly #run: Run;
	readonly #finished: (item: FileItem, one: Upload) => void;
	readonly #words: (error: unknown) => string;
	readonly #limit: number;

	constructor(
		run: Run,
		finished: (item: FileItem, one: Upload) => void,
		words: (error: unknown) => string,
		limit = 3
	) {
		this.#run = run;
		this.#finished = finished;
		this.#words = words;
		this.#limit = limit;
	}

	add(files: File[], folder: string, replaces?: string) {
		this.list = [
			...this.list,
			...files.map((file) => ({
				id: this.#next++,
				file,
				folder,
				replaces,
				done: 0,
				state: 'waiting' as const,
				problem: ''
			}))
		];
		this.#pump();
	}

	retry(id: number) {
		this.#patch(id, { state: 'waiting', done: 0, problem: '' });
		this.#pump();
	}

	dismiss(id: number) {
		this.list = this.list.filter((one) => one.id !== id);
	}

	#patch(id: number, change: Partial<Upload>) {
		this.list = this.list.map((one) => (one.id === id ? { ...one, ...change } : one));
	}

	#pump() {
		for (const one of this.list) {
			if (this.list.filter((other) => other.state === 'running').length >= this.#limit) return;
			if (one.state !== 'waiting') continue;
			const job = this.#run(one, (done) => this.#patch(one.id, { done }));
			if (!job) continue;
			this.#patch(one.id, { state: 'running' });
			job
				.then((item) => {
					this.dismiss(one.id);
					this.#finished(item, one);
				})
				.catch((error: unknown) =>
					this.#patch(one.id, { state: 'failed', problem: this.#words(error) })
				)
				.finally(() => this.#pump());
		}
	}
}
