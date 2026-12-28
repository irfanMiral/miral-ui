<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	interface Props {
		items: T[];
		/** A stable key per item, never the index. */
		itemKey: (item: T) => string | number;
		/** What an item says. */
		children: Snippet<[T]>;
		/** Makes what an item says a link, to the page it is about. */
		href?: (item: T) => string;
		/** At the end of its line: an amount, a status, a button. */
		end?: Snippet<[T]>;
		label?: string;
		/** Shown when there are no items. */
		empty?: string;
	}

	const { items, itemKey, children, href, end, label, empty }: Props = $props();
</script>

<!-- A short ruled list inside a section. With columns use Table, for data from a server ListView. -->
{#if items.length === 0}
	{#if empty}<p class="m-0 text-muted-foreground">{empty}</p>{/if}
{:else}
	<ul aria-label={label} class="m-0 flex list-none flex-col p-0">
		{#each items as item (itemKey(item))}
			<li
				class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border py-1.5 last:border-b-0"
			>
				<div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
					{#if href}
						<a href={href(item)} class="text-foreground underline-offset-4 hover:underline">
							{@render children(item)}
						</a>
					{:else}
						{@render children(item)}
					{/if}
				</div>
				{#if end}
					<div class="miral-lineend flex shrink-0 items-center gap-2 tabular-nums">
						{@render end(item)}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
