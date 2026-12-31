import { getViewHost } from '../kernel/view-host';
import { getWorkbench } from '../kernel/workbench.svelte';
import type { FormLabels } from './types';

interface Options {
	/** Names the form in a message about it, like "Units". */
	name: string;
	/** True while there is something to save. */
	dirty: () => boolean;
	/** Sends the changes. Throw to say it failed; the tab's other forms are still saved. */
	save: () => Promise<void>;
	/** Takes the changes back. */
	discard: () => void;
	errorText: (error: unknown) => string;
	labels: Pick<FormLabels, 'save' | 'saving' | 'cancel' | 'unsaved' | 'keep'>;
}

/** Gives a part of a page that saves by itself (a grid of lines) the tab header's Save and Discard, as a
 *  `FormView` does, so there is one Save and it saves every part with changes. Call it while the part is
 *  made. */
export function useTabForm(options: () => Options) {
	const workbench = getWorkbench();
	const host = getViewHost();
	let saving = $state(false);
	let failure = $state('');

	$effect(() => {
		const id = host?.tabId;
		if (!id || host.embedded) return;
		const own = options();
		let live = true;
		const off = workbench.forms.add(id, {
			get dirty() {
				return live ? options().dirty() : false;
			},
			get saving() {
				return live ? saving : false;
			},
			get saveLabel() {
				return live && saving ? own.labels.saving : own.labels.save;
			},
			cancelLabel: own.labels.cancel,
			unsavedLabel: own.labels.unsaved,
			keepLabel: own.labels.keep,
			name: own.name,
			get failure() {
				return live ? failure : '';
			},
			focus: () => undefined,
			save: async () => {
				saving = true;
				failure = '';
				try {
					await options().save();
					return true;
				} catch (error) {
					failure = own.errorText(error);
					return false;
				} finally {
					saving = false;
				}
			},
			cancel: () => options().discard()
		});
		return () => {
			live = false;
			off();
		};
	});
}
