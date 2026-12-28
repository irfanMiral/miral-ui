<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		/** What hangs off the main part: pictures, labels, facts. */
		aside: Snippet;
	}

	const { children, aside }: Props = $props();
</script>

<!-- A page's main part and what goes with it: beside it from 64rem of room, else under it. -->
<div class="@container min-w-0">
	<div class="grid items-start gap-4 @5xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
		<div class="flex min-w-0 flex-col gap-4">{@render children()}</div>
		<div class="flex min-w-0 flex-col gap-4">{@render aside()}</div>
	</div>
</div>
