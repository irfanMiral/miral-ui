<script lang="ts">
	import type { Component } from 'svelte';

	interface Stat {
		label: string;
		value: string;
		/** One line under the value, like "vs last week". */
		hint?: string;
		/** How the value changed, like "+12%". The tone says whether that is good. */
		change?: { text: string; tone?: 'success' | 'danger' };
		icon?: Component;
		/** Where the figure comes from. The whole tile takes the press. */
		href?: string;
	}

	interface Props {
		items: Stat[];
		class?: string;
	}

	const { items, class: className }: Props = $props();
	const tones = { success: 'text-success', danger: 'text-danger' };
</script>

<!-- The headline numbers of an overview or report: same tile, same type scale, everywhere. The tiles
     share a row and the last row's tiles grow, so no row has a hole. Inside a card they are plain
     figures, which stand in columns. -->
<dl
	class={[
		'm-0 flex flex-wrap gap-3 [.miral-card_&]:grid [.miral-card_&]:[grid-template-columns:repeat(auto-fill,minmax(min(100%,8.5rem),1fr))]',
		className
	]}
>
	{#each items as stat, at (at)}
		<div
			class="miral-card relative flex min-w-0 flex-[1_1_11rem] flex-col gap-1 max-md:basis-[calc(50%-0.375rem)]"
		>
			<dt class="flex items-center gap-2 text-muted-foreground">
				{#if stat.icon}<stat.icon class="size-4 shrink-0" aria-hidden="true" />{/if}
				<span class="truncate">{stat.label}</span>
			</dt>
			<dd class="m-0 truncate text-xl font-semibold">
				{#if stat.href}
					<a href={stat.href} class="no-underline after:absolute after:inset-0">{stat.value}</a>
				{:else}
					{stat.value}
				{/if}
			</dd>
			{#if stat.hint || stat.change}
				<dd class="m-0 text-xs text-muted-foreground">
					{#if stat.change}
						<span class={['font-semibold', stat.change.tone && tones[stat.change.tone]]}>
							{stat.change.text}
						</span>
					{/if}
					{stat.hint}
				</dd>
			{/if}
		</div>
	{/each}
</dl>
