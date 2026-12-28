<script lang="ts">
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle
	} from '@ui-sdk/svelte/alert-dialog';
	import type { Workbench } from '../kernel/workbench.svelte';
	import type { ShellLabels } from './types';

	const { workbench, labels }: { workbench: Workbench; labels: ShellLabels } = $props();

	// The tab model only waits for a promise; this dialog is what settles it.
	let asking = $state<{ titles: string[]; answer: (discard: boolean) => void }>();
	$effect(() => {
		workbench.tabs.guard = (titles) => new Promise((answer) => (asking = { titles, answer }));
		return () => (workbench.tabs.guard = undefined);
	});
	function answer(discard: boolean) {
		asking?.answer(discard);
		asking = undefined;
	}
</script>

<svelte:window
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (workbench.tabs.dirty.size > 0) event.preventDefault();
	}}
/>

<AlertDialog open={!!asking} onOpenChange={(open) => !open && answer(false)}>
	<AlertDialogBackdrop />
	<AlertDialogContent>
		<div data-slot="stack" class="grid gap-2">
			<AlertDialogTitle>{labels.unsavedTitle}</AlertDialogTitle>
			<AlertDialogDescription>
				{labels.unsavedBody}
				{asking?.titles.join(', ')}
			</AlertDialogDescription>
		</div>
		<div data-slot="row">
			<AlertDialogClose>{labels.keepEditing}</AlertDialogClose>
			<AlertDialogClose data-variant="destructive" onclick={() => answer(true)}>
				{labels.discard}
			</AlertDialogClose>
		</div>
	</AlertDialogContent>
</AlertDialog>
