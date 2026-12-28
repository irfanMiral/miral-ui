<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title?: string;
		class?: string;
		actions?: Snippet;
		children: Snippet;
	}

	const { title, class: className, actions, children }: Props = $props();
</script>

<section
	class={['rounded-ui border border-border bg-surface text-foreground shadow-xs', className]}
>
	{#if title || actions}
		<header
			class="flex items-center justify-between gap-4 border-b border-border px-[calc(var(--miral-space,0.25rem)*5)] py-[calc(var(--miral-space,0.25rem)*3)]"
		>
			{#if title}<h2
					class="text-[length:calc(var(--miral-font-size,0.875rem)+0.0625rem)] font-semibold"
				>
					{title}
				</h2>{/if}
			{#if actions}<div class="flex items-center gap-2">{@render actions()}</div>{/if}
		</header>
	{/if}
	<div class="p-[calc(var(--miral-space,0.25rem)*5)]">{@render children()}</div>
</section>
