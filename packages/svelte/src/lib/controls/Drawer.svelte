<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Drawer as Root,
		DrawerBackdrop,
		DrawerClose,
		DrawerContent,
		DrawerDescription,
		DrawerTitle
	} from '@ui-sdk/svelte/drawer';

	interface Props {
		open?: boolean;
		title: string;
		description?: string;
		/** Which edge the sheet slides from. `start` and `end` follow text direction. */
		side?: 'top' | 'bottom' | 'start' | 'end' | 'left' | 'right';
		closeLabel?: string;
		children: Snippet;
		footer?: Snippet;
	}

	let {
		open = $bindable(false),
		title,
		description,
		side = 'end',
		closeLabel = 'Close',
		children,
		footer
	}: Props = $props();
</script>

<Root bind:open {side}>
	<DrawerBackdrop />
	<DrawerContent>
		<div data-slot="stack">
			<DrawerTitle>{title}</DrawerTitle>
			{#if description}<DrawerDescription>{description}</DrawerDescription>{/if}
		</div>
		<div>{@render children()}</div>
		{#if footer}<div data-slot="row">{@render footer()}</div>{/if}
		<DrawerClose aria-label={closeLabel} data-miral-close>×</DrawerClose>
	</DrawerContent>
</Root>
