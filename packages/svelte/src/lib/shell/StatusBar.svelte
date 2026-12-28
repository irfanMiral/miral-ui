<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Names the bar for screen readers, like "Status". */
		label: string;
		start?: Snippet;
		end?: Snippet;
	}

	const { label, start, end }: Props = $props();
</script>

<footer
	aria-label={label}
	class="miral-chrome miral-statusbar flex h-[calc(var(--miral-space)*7)] shrink-0 items-stretch justify-between gap-3 px-3 text-2xs text-muted-foreground"
>
	<div class="flex items-center gap-3">{@render start?.()}</div>
	<div class="flex items-center gap-3">{@render end?.()}</div>
</footer>
