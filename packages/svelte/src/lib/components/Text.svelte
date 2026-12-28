<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `muted` is second in rank, `danger` is wrong or below zero. */
		tone?: 'muted' | 'danger';
		strong?: boolean;
		/** Figures of equal width, so numbers line up. */
		numeric?: boolean;
		/** Codes, keys and addresses: equal widths, and they may break anywhere. */
		code?: boolean;
		/** One line, cut with dots. */
		truncate?: boolean;
		/** No longer valid, like a reversed entry. */
		struck?: boolean;
		/** A paragraph of its own instead of words in a line. */
		block?: boolean;
		children: Snippet;
	}

	const { tone, strong, numeric, code, truncate, struck, block, children }: Props = $props();
</script>

<svelte:element
	this={block ? 'p' : 'span'}
	class={[
		block && 'm-0 max-w-3xl',
		tone === 'muted' && 'text-muted-foreground',
		tone === 'danger' && 'text-danger',
		strong && 'text-foreground',
		numeric && 'tabular-nums',
		code && 'font-mono break-all',
		truncate && 'truncate',
		struck && 'line-through',
		'[&_a]:underline'
	]}
>
	{@render children()}
</svelte:element>
