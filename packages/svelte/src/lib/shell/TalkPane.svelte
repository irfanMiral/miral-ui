<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** The name of what is open, like the subject of a conversation. */
		title: string;
		/** Words under the title, like the channel. */
		sub?: string;
		/** Icon buttons at the end of the title line. */
		tools?: Snippet;
		/** What stands in front of everything else, like the history to pick from; give it only while it shows. */
		over?: Snippet;
		/** The box to answer in, kept at the bottom edge. */
		foot?: Snippet;
		/** The talk; it scrolls. */
		children: Snippet;
	}

	const { title, sub = '', tools, over, foot, children }: Props = $props();
</script>

<!-- The inside of a right panel entry: a line with the name of what is open and its icons, the talk
     under it, the box to answer in at the bottom, and a list that opens over all of it. -->
<div class="relative flex h-full min-h-0 flex-col">
	<header class="flex h-9 shrink-0 items-center gap-1 px-3">
		<strong class="min-w-0 flex-1 truncate">{title}</strong>
		{@render tools?.()}
	</header>
	{#if sub}<p class="m-0 shrink-0 px-3 pb-1 text-muted-foreground">{sub}</p>{/if}
	<div class="min-h-0 flex-1 overflow-y-auto p-3">{@render children()}</div>
	{#if foot}<div class="shrink-0 p-3">{@render foot()}</div>{/if}
	{#if over}
		<div class="absolute inset-x-0 top-9 bottom-0 z-10 flex flex-col gap-2 bg-surface p-3">
			{@render over()}
		</div>
	{/if}
</div>
