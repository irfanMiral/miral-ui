<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Tooltip as Root, TooltipContent, TooltipTrigger } from '@ui-sdk/svelte/tooltip';

	interface Props {
		/** Plain text only. A tooltip can't be focused. */
		text: string;
		/** The element that shows the hint. It must be focusable, such as a Button. */
		children: Snippet;
	}

	const { text, children }: Props = $props();
</script>

<Root>
	<TooltipTrigger>
		{#snippet render({ props })}
			<span {...props} style="display: contents">{@render children()}</span>
		{/snippet}
	</TooltipTrigger>
	<TooltipContent>{text}</TooltipContent>
</Root>
