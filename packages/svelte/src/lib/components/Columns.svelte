<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `narrow` lets three or four small blocks share a line. */
		size?: 'normal' | 'narrow';
		children: Snippet;
	}

	const { size = 'normal', children }: Props = $props();
</script>

<!-- Blocks of equal rank side by side, as many as fit the pane. -->
<div
	class={[
		'grid min-w-0 gap-4',
		size === 'narrow'
			? '[grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr))]'
			: '[grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr))]'
	]}
>
	{@render children()}
</div>
