import type { Workbench } from '../kernel/workbench.svelte';
import type { BulkAction, ListLabels } from './types';

/** Runs an action on rows and offers Undo when it has one. The caller loads the lists again. */
export async function runBulk(
	workbench: Workbench,
	action: BulkAction,
	ids: string[],
	labels: NonNullable<ListLabels['bulk']>
) {
	await action.run(ids);
	const { undo } = action;
	if (!undo) return;
	workbench.panel.notify('success', undo.done(ids.length), {
		label: labels.undo,
		failed: labels.undoFailed,
		run: async () => {
			await undo.run(ids);
			workbench.invalidate();
		}
	});
}
