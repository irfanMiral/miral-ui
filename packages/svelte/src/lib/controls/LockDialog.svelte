<!--
	@component
	Stands in front of the page until the app opens it again, such as for a session that ended while
	somebody was working. The page stays as it is underneath, with everything typed. It has no close
	button, and Escape does not close it.
-->
<script lang="ts">
	import {
		Dialog,
		DialogBackdrop,
		DialogContent,
		DialogDescription,
		DialogTitle
	} from '@ui-sdk/svelte/dialog';
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		description?: string;
		children: Snippet;
	}
	const { open, title, description, children }: Props = $props();
</script>

<Dialog {open} onOpenChange={(_next, details) => details.cancel()}>
	<DialogBackdrop />
	<DialogContent class="max-w-sm">
		<div data-slot="stack">
			<DialogTitle>{title}</DialogTitle>
			{#if description}<DialogDescription>{description}</DialogDescription>{/if}
		</div>
		{@render children()}
	</DialogContent>
</Dialog>
