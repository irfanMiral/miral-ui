<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Dialog as Root,
		DialogBackdrop,
		DialogClose,
		DialogContent,
		DialogDescription,
		DialogTitle
	} from '@ui-sdk/svelte/dialog';

	interface Props {
		open?: boolean;
		title: string;
		description?: string;
		/** `wide` has room for a table or two columns of fields. */
		size?: 'normal' | 'wide';
		class?: string;
		/** Label for the corner close button. */
		closeLabel?: string;
		onclose?: () => void;
		children: Snippet;
		footer?: Snippet;
	}

	let {
		open = $bindable(false),
		title,
		description,
		size = 'normal',
		class: className,
		closeLabel = 'Close',
		onclose,
		children,
		footer
	}: Props = $props();

	let wasOpen = false;
	$effect(() => {
		if (wasOpen && !open) onclose?.();
		wasOpen = open;
	});
</script>

<Root bind:open>
	<DialogBackdrop />
	<DialogContent class={className} data-size={size}>
		<div data-slot="stack">
			<DialogTitle>{title}</DialogTitle>
			{#if description}<DialogDescription>{description}</DialogDescription>{/if}
		</div>
		<div>{@render children()}</div>
		{#if footer}<div data-slot="row">{@render footer()}</div>{/if}
		<DialogClose aria-label={closeLabel} data-miral-close>×</DialogClose>
	</DialogContent>
</Root>
