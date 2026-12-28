import { untrack } from 'svelte';
import { loadDraft, removeDraft, saveDraft } from '../storage/drafts';

type Values = Record<string, string>;

interface Options {
	enabled: () => boolean;
	key: () => string;
	/** The values to keep; leave out what must never be stored, like a password. */
	values: () => Values;
	/** Something on screen differs from what is saved. */
	dirty: () => boolean;
	/** The draft holds something that is not on screen. */
	differs: (draft: Values) => boolean;
	/** Puts a draft on screen. */
	restore: (draft: Values) => void;
}

/** Keeps a form's unsaved values on this device, so they survive a reload or a crash. They are
 *  offered, never put on screen unasked: a form that opens shows what is saved. */
export function createFormDraft({ enabled, key, values, dirty, differs, restore }: Options) {
	let offered = $state.raw<Values>();
	// The first look at storage must finish before anything is written, or it would erase the draft.
	let ready = $state(false);
	// Storage holds newer edits on top of the offered draft.
	let mixed = false;

	// Looks once for a draft when the form opens.
	$effect(() => {
		if (!enabled()) return;
		const name = key();
		void loadDraft(name)
			.then((draft) => {
				if (!draft) return;
				if (untrack(() => differs(draft.values))) offered = draft.values;
				else void removeDraft(name);
			})
			.finally(() => (ready = true));
	});

	// Writes the draft shortly after the last keystroke, and drops it once nothing differs. While an
	// older one waits for an answer it stays in there too.
	$effect(() => {
		if (!enabled() || !ready) return;
		const name = key();
		const snapshot = values();
		const edited = dirty();
		const waiting = offered;
		const timer = setTimeout(() => {
			if (edited) {
				void saveDraft(name, { ...waiting, ...snapshot });
				mixed = Boolean(waiting);
			} else if (!waiting) void removeDraft(name);
			else if (mixed) {
				void saveDraft(name, waiting);
				mixed = false;
			}
		}, 400);
		return () => clearTimeout(timer);
	});

	return {
		/** An earlier draft waits for a yes or a no. */
		get offered() {
			return offered !== undefined;
		},
		restore() {
			if (offered) restore(offered);
			offered = undefined;
		},
		/** After a save, or a no, there is nothing left to offer. */
		drop() {
			offered = undefined;
			if (enabled()) void removeDraft(key());
		}
	};
}
