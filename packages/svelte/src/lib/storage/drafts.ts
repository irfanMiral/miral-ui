// Unsaved form values, kept on this device so a reload, crash or closed tab loses nothing.
// Never holds secrets: password fields are not stored.

import { owned } from './person';

const DB = 'miral-drafts';
const STORE = 'drafts';
const VERSION = 1;
/** A draft nobody came back to is dropped after this long. */
const MAX_AGE_MS = 72 * 60 * 60 * 1000;

export interface Draft {
	values: Record<string, string>;
	savedAt: number;
}

const done = <T>(request: IDBRequest<T>) =>
	new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('the browser storage failed'));
	});

function open(): Promise<IDBDatabase> {
	const request = indexedDB.open(DB, VERSION);
	request.onupgradeneeded = () => request.result.createObjectStore(STORE);
	return done(request);
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>) {
	const db = await open();
	try {
		return await done(act(db.transaction(STORE, mode).objectStore(STORE)));
	} finally {
		db.close();
	}
}

const available = () => typeof indexedDB !== 'undefined';

export async function loadDraft(key: string): Promise<Draft | undefined> {
	if (!available()) return undefined;
	try {
		const draft = await run('readonly', (s) => s.get(owned(key)) as IDBRequest<Draft | undefined>);
		if (!draft) return undefined;
		if (Date.now() - draft.savedAt > MAX_AGE_MS) {
			await removeDraft(key);
			return undefined;
		}
		return draft;
	} catch {
		return undefined;
	}
}

export async function saveDraft(key: string, values: Record<string, string>): Promise<void> {
	if (!available()) return;
	try {
		await run('readwrite', (s) =>
			s.put({ values, savedAt: Date.now() } satisfies Draft, owned(key))
		);
	} catch {
		// A full or blocked disk must never break editing.
	}
}

export async function removeDraft(key: string): Promise<void> {
	if (!available()) return;
	try {
		await run('readwrite', (s) => s.delete(owned(key)));
	} catch {
		// Nothing to clean up.
	}
}

/** Called on logout: a shared computer keeps no unsaved work, of anybody. */
export async function clearDrafts(): Promise<void> {
	if (!available()) return;
	try {
		await run('readwrite', (s) => s.clear());
	} catch {
		// Nothing to clean up.
	}
}
