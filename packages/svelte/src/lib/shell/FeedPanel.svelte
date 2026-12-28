<!--
	@component
	Lines for a panel of the window: when it happened, what it says, and what can be done with it. The
	panels for problems and activity use it, so they look and behave the same. A line may open
	something, have its own small actions, and the list may ask for older lines when it ends.
-->
<script lang="ts" module>
	import type { Component } from 'svelte';

	export interface FeedAction {
		id: string;
		label: string;
		icon: Component<{ class?: string }>;
		run: () => void | Promise<void>;
	}
	export interface FeedRow {
		id: string;
		/** Already translated and formatted. */
		at?: string;
		/** The whole time, shown when the pointer rests on `at`. */
		atTitle?: string;
		text: string;
		/** The record the line is about; its name is a link inside the line. */
		target?: { label: string; run: () => void };
		/** A quieter second part of the line, such as who did it. */
		detail?: string;
		tone?: 'danger' | 'warning' | 'muted';
		/** Names what pressing the line opens; without it the line is plain. */
		open?: { label: string; run: () => void };
		actions?: FeedAction[];
	}
</script>

<script lang="ts">
	import Button from '../controls/Button.svelte';
	import IconButton from '../components/IconButton.svelte';

	interface Props {
		rows: FeedRow[];
		empty: string;
		/** Older lines exist: read when the list is scrolled to its end. */
		more?: () => void | Promise<void>;
	}
	import { untrack } from 'svelte';
	const { rows, empty, more }: Props = $props();
	let end = $state<HTMLElement>();
	// Asks again after each answer while the end of the list is still in view.
	$effect(() => {
		void rows.length;
		const watched = end;
		if (!watched || !more) return;
		const ask = more;
		const look = new IntersectionObserver((seen) => {
			if (seen.some((one) => one.isIntersecting)) void untrack(() => ask());
		});
		look.observe(watched);
		return () => look.disconnect();
	});
	const tone = { danger: 'text-danger', warning: 'text-warning', muted: 'text-muted-foreground' };
</script>

<div class="@container flex h-full flex-col">
	{#if rows.length === 0}
		<p class="p-3 text-muted-foreground">{empty}</p>
	{:else}
		<ul class="min-h-0 flex-1 divide-y divide-border/60 overflow-y-auto">
			{#each rows as row (row.id)}
				<li class="flex items-center gap-3 px-3 py-1 @max-xl:flex-wrap @max-xl:gap-y-0">
					{#if row.at}
						<time
							class="w-24 shrink-0 whitespace-nowrap text-muted-foreground tabular-nums @max-xl:flex-1"
							title={row.atTitle}
						>
							{row.at}
						</time>
					{/if}
					<span
						class={[
							'min-w-0 flex-1 truncate @max-xl:order-first @max-xl:basis-full @max-xl:pt-0.5',
							row.tone && tone[row.tone]
						]}
						title={row.text}
					>
						{row.text}
						{#if row.target}
							<button
								type="button"
								class="cursor-pointer font-medium text-foreground underline-offset-2 hover:underline"
								onclick={row.target.run}
							>
								{row.target.label}
							</button>
						{/if}
						{#if row.detail}<span class="text-muted-foreground"> {row.detail}</span>{/if}
					</span>
					{#if row.open}
						<Button data-variant="ghost" onclick={row.open.run}>{row.open.label}</Button>
					{/if}
					{#each row.actions ?? [] as action (action.id)}
						<IconButton
							size="xs"
							icon={action.icon}
							label={action.label}
							onclick={() => void action.run()}
						/>
					{/each}
				</li>
			{/each}
			{#if more}<li bind:this={end} class="h-px" role="presentation"></li>{/if}
		</ul>
	{/if}
</div>
