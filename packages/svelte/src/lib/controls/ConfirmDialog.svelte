<script lang="ts">
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle
	} from '@ui-sdk/svelte/alert-dialog';

	interface Props {
		open?: boolean;
		title: string;
		description?: string;
		confirmLabel?: string;
		cancelLabel?: string;
		/** Styles the confirm answer as a destructive action. */
		danger?: boolean;
		onconfirm: () => unknown;
	}

	let {
		open = $bindable(false),
		title,
		description,
		confirmLabel = 'Confirm',
		cancelLabel = 'Cancel',
		danger = false,
		onconfirm
	}: Props = $props();
</script>

<AlertDialog bind:open>
	<AlertDialogBackdrop />
	<AlertDialogContent>
		<div data-slot="stack">
			<AlertDialogTitle>{title}</AlertDialogTitle>
			{#if description}<AlertDialogDescription>{description}</AlertDialogDescription>{/if}
		</div>
		<div data-slot="row">
			<AlertDialogClose value="cancel">{cancelLabel}</AlertDialogClose>
			<AlertDialogClose
				value="confirm"
				data-variant={danger ? 'destructive' : 'solid'}
				onclick={() => onconfirm()}
			>
				{confirmLabel}
			</AlertDialogClose>
		</div>
	</AlertDialogContent>
</AlertDialog>
