<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `tight` for things that belong together, like a name and its line. */
		gap?: 'tight' | 'normal';
		/** Newer figures are on their way: the old ones stay in place, faded. */
		busy?: boolean;
		children: Snippet;
	}

	const { gap = 'normal', busy = false, children }: Props = $props();
</script>

<!-- Things under each other. -->
<div
	aria-busy={busy || undefined}
	class={[
		'flex min-w-0 flex-col transition-opacity',
		gap === 'tight' ? 'gap-1' : 'gap-4',
		busy && 'opacity-60'
	]}
>
	{@render children()}
</div>
