<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Popover as Root,
		PopoverContent,
		PopoverDescription,
		PopoverTitle,
		PopoverTrigger
	} from '@ui-sdk/svelte/popover';

	interface Props {
		title: string;
		description?: string;
		open?: boolean;
		/** The trigger button text. */
		trigger: Snippet;
		children?: Snippet;
	}

	let { title, description, open = $bindable(false), trigger, children }: Props = $props();
</script>

<Root bind:open>
	<PopoverTrigger>{@render trigger()}</PopoverTrigger>
	<PopoverContent>
		<PopoverTitle>{title}</PopoverTitle>
		{#if description}<PopoverDescription>{description}</PopoverDescription>{/if}
		{@render children?.()}
	</PopoverContent>
</Root>
