<script module lang="ts">
	export interface QrCard {
		id: string;
		/** What the code says when it is scanned, usually an address. */
		value: string;
		title: string;
		text?: string;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import QrCode from './QrCode.svelte';

	interface Props {
		items: QrCard[];
		label?: string;
		/** Buttons under a code. They are left out on paper. */
		actions?: Snippet<[QrCard]>;
	}

	const { items, label, actions }: Props = $props();
</script>

<!-- Codes to cut out and put on tables, shelves or doors. -->
<ul
	aria-label={label}
	class="m-0 grid list-none [grid-template-columns:repeat(auto-fill,minmax(11rem,1fr))] gap-4 p-0"
>
	{#each items as item (item.id)}
		<li
			class="flex min-w-0 break-inside-avoid flex-col items-center gap-2 rounded-ui border border-border p-3 text-center"
		>
			<QrCode value={item.value} label={item.title} />
			<strong class="max-w-full truncate">{item.title}</strong>
			{#if item.text}<span class="text-sm text-muted-foreground">{item.text}</span>{/if}
			{#if actions}<div class="flex flex-wrap justify-center gap-1">
					{@render actions(item)}
				</div>{/if}
		</li>
	{/each}
</ul>
