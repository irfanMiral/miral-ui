<script lang="ts">
	import {
		Toast,
		ToastAction,
		ToastClose,
		ToastDescription,
		ToastRegion,
		ToastTitle
	} from '@ui-sdk/svelte/toast';

	interface Props {
		closeLabel?: string;
		/** Leaves the workbench's lower bars free, where a form keeps its Save button. */
		raised?: boolean;
	}

	const { closeLabel = 'Close', raised = false }: Props = $props();
</script>

<ToastRegion data-raised={raised ? '' : undefined}>
	<Toast>
		<ToastTitle />
		<ToastDescription />
		<ToastAction data-variant="outline" />
		<ToastClose aria-label={closeLabel} />
	</Toast>
</ToastRegion>
