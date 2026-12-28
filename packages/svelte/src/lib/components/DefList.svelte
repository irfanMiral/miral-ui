<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Item {
		label: string;
		value: string | number;
		/** The line that counts, like the total. */
		strong?: boolean;
		/** An aside that is no part of the sum, like the tax inside a total (`sums` layout). */
		quiet?: boolean;
	}

	interface Props {
		items: Item[];
		/** `facts`: label and value side by side. `rows`: a ruled list with values at the end, for
		 *  amounts and counts. `sums`: a short column of amounts at the end, as under an invoice. */
		layout?: 'facts' | 'rows' | 'sums';
		class?: string;
		/** Shown instead of the list when there are no items. */
		empty?: string;
		children?: Snippet<[Item]>;
	}

	const { items, layout = 'facts', class: className, empty, children }: Props = $props();
</script>

{#if items.length === 0 && empty}
	<p class="m-0 text-muted-foreground">{empty}</p>
{:else if layout === 'rows'}
	<dl class={['m-0 flex flex-col', className]}>
		{#each items as item, at (at)}
			<div class="flex justify-between gap-4 border-b border-border py-1.5">
				<!-- A short label stays on one line; the value takes the rest. -->
				<dt class="max-w-1/2 shrink-0">{item.label}</dt>
				<dd class="m-0 min-w-0 text-end wrap-anywhere tabular-nums">
					{#if children}{@render children(item)}{:else}{item.value}{/if}
				</dd>
			</div>
		{/each}
	</dl>
{:else if layout === 'sums'}
	<dl
		class={[
			'm-0 ms-auto grid min-w-[min(100%,16rem)] grid-cols-[1fr_auto] gap-x-6 gap-y-1',
			className
		]}
	>
		{#each items as item, at (at)}
			<dt class={item.strong ? 'font-semibold' : 'text-muted-foreground'}>{item.label}</dt>
			<dd
				class={[
					'm-0 text-end tabular-nums',
					item.strong && 'font-semibold',
					item.quiet && 'text-muted-foreground'
				]}
			>
				{item.value}
			</dd>
		{/each}
	</dl>
{:else}
	<dl class={['m-0 grid grid-cols-[clamp(7rem,38%,12rem)_1fr] gap-x-6 gap-y-2', className]}>
		{#each items as item, at (at)}
			<dt class="text-muted-foreground">{item.label}</dt>
			<dd class="m-0 min-w-0 wrap-anywhere">
				{#if children}{@render children(item)}{:else}{item.value}{/if}
			</dd>
		{/each}
	</dl>
{/if}
