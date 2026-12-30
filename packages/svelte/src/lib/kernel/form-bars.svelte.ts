import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

/** The Save and Discard of a form. The tab's header shows them, on every page, so people always look in
 *  the same spot. */
export interface FormBar {
	dirty: boolean;
	saving: boolean;
	saveLabel: string;
	cancelLabel: string;
	/** The label of Apply, which saves and keeps the tab open. */
	applyLabel?: string;
	/** Said while there are unsaved changes. */
	unsavedLabel?: string;
	/** The "no" of the question before Discard; without it nothing is asked. */
	keepLabel?: string;
	/** What names the form in a message about it. */
	name: string;
	/** Why the last save failed, or empty. */
	failure: string;
	/** True when it was saved. */
	save: () => Promise<boolean>;
	cancel: () => void;
	/** A second way to send, beside Save (an invoice issued, or kept as a draft). */
	alternative?: { label: string; save: () => Promise<boolean> };
	/** Takes the focus to what went wrong. */
	focus: () => void;
}

/** A tab's forms as one. */
export interface TabBar extends Omit<
	FormBar,
	'save' | 'name' | 'failure' | 'focus' | 'alternative'
> {
	/** The second way to send of the form that has one. Says what failed, or nothing. */
	alternative?: { label: string; save: () => Promise<string> };
	/** Saves the forms with changes one after the other; the ones that fail stay as they were. Says what
	 *  failed, by form, or nothing when all went well. */
	save: () => Promise<string>;
}

/** The forms of each tab. A page may hold several (a form and a section with its own fields); the
 *  header has one Save and one Discard that act on every form with changes. */
export class FormBars {
	#all = new SvelteMap<string, FormBar[]>();

	/** Registers a form of the tab; returns the function that removes it. */
	add(tabId: string, bar: FormBar): () => void {
		// Called inside an effect: reading the list here must not make that effect depend on it.
		untrack(() => this.#all.set(tabId, [...(this.#all.get(tabId) ?? []), bar]));
		return () =>
			untrack(() => {
				const rest = (this.#all.get(tabId) ?? []).filter((one) => one !== bar);
				if (rest.length > 0) this.#all.set(tabId, rest);
				else this.#all.delete(tabId);
			});
	}

	/** The tab's forms as one: dirty and saving when any is. */
	of(tabId: string): TabBar | undefined {
		const bars = this.#all.get(tabId);
		if (!bars) return undefined;
		const [first] = bars;
		const changed = () => bars.filter((bar) => bar.dirty);
		return {
			get dirty() {
				return bars.some((bar) => bar.dirty);
			},
			get saving() {
				return bars.some((bar) => bar.saving);
			},
			saveLabel: bars.find((bar) => bar.saving)?.saveLabel ?? first.saveLabel,
			cancelLabel: first.cancelLabel,
			applyLabel: first.applyLabel,
			unsavedLabel: first.unsavedLabel,
			keepLabel: first.keepLabel,
			alternative: (() => {
				const own = bars.find((bar) => bar.alternative);
				const extra = own?.alternative;
				if (!own || !extra) return undefined;
				return {
					label: extra.label,
					save: async () => {
						if (await extra.save()) return '';
						own.focus();
						return own.failure;
					}
				};
			})(),
			async save() {
				const failed: FormBar[] = [];
				for (const bar of changed()) if (!(await bar.save())) failed.push(bar);
				failed[0]?.focus();
				return failed
					.map((bar) => (bar.name ? `${bar.name}: ${bar.failure}` : bar.failure))
					.join(' ');
			},
			cancel: () => changed().forEach((bar) => bar.cancel())
		};
	}
}
