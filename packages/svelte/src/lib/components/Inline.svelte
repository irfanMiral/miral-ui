<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `between` pushes the last to the end, `end` pushes all of them. */
		align?: 'start' | 'between' | 'end';
		/** Stay on one line: what does not fit is cut by the parts inside, like a truncated name. */
		nowrap?: boolean;
		children: Snippet;
	}

	const { align = 'start', nowrap, children }: Props = $props();

	const aligns = { start: '', between: 'justify-between', end: 'justify-end' };
</script>

<!-- Things beside each other, on the next line when there is no room: buttons, filters, a status. -->
<div
	class={[
		'miral-inline flex min-w-0 items-center gap-2',
		nowrap ? 'flex-nowrap' : 'flex-wrap',
		aligns[align]
	]}
>
	{@render children()}
</div>
