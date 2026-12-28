<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		at: { x: number; y: number };
		/** Letting go here does nothing. */
		refused?: boolean;
		children: Snippet;
	}
	const { at, refused = false, children }: Props = $props();
</script>

<div
	class="miral-drag-ghost"
	aria-hidden="true"
	data-refused={refused || undefined}
	style:translate="{at.x + 12}px {at.y + 8}px"
>
	{@render children()}
</div>
