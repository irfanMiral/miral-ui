<script lang="ts">
	import Empty from './Empty.svelte';

	interface Item {
		id: string;
		label: string;
		/** What the bar shows. */
		value: number;
		/** The value as people read it. */
		text: string;
		/** A second, quiet figure, like how many were sold. */
		hint?: string;
		href?: string;
	}

	interface Props {
		/** Names the list for screen readers. */
		label: string;
		/** Biggest first. */
		items: Item[];
		empty: string;
	}

	const { label, items, empty }: Props = $props();
	const biggest = $derived(Math.max(0, ...items.map((item) => item.value)));
</script>

<!-- A ranking: best products, busiest categories. -->
{#if items.length === 0}
	<Empty text={empty} />
{:else}
	<ol class="miral-barlist" aria-label={label}>
		{#each items as item (item.id)}
			<li>
				<div class="flex items-baseline gap-3">
					{#if item.href}
						<a href={item.href} class="min-w-0 flex-1 truncate no-underline hover:underline">
							{item.label}
						</a>
					{:else}
						<span class="min-w-0 flex-1 truncate">{item.label}</span>
					{/if}
					{#if item.hint}<span class="text-xs text-muted-foreground">{item.hint}</span>{/if}
					<span class="font-semibold tabular-nums">{item.text}</span>
				</div>
				<div data-track>
					<div style:width="{biggest > 0 ? (Math.max(0, item.value) / biggest) * 100 : 0}%"></div>
				</div>
			</li>
		{/each}
	</ol>
{/if}
