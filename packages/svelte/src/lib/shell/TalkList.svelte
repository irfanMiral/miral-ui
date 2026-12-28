<!--
	@component
	The conversations to pick from, in the right panel: a choice of lists at the top, a search, and the
	conversations. Everything stands on one left line and ends on one right line. A row has two lines:
	what it is about with how long it waits, and who and what. The open one is marked.
-->
<script lang="ts" module>
	import type { Component } from 'svelte';

	export interface TalkRow {
		id: string;
		/** The channel of the conversation. */
		icon: Component<{ class?: string }>;
		title: string;
		/** How long it waits, already worded. */
		wait: string;
		/** Who, and the last words after it; cut with dots when they do not fit. */
		who: string;
		last?: string;
		/** Quiet ink at the end of the second line, like an order number. */
		quiet?: string;
		/** A state the chosen list does not already say. */
		badge?: string;
	}
</script>

<script lang="ts">
	import { SearchIcon } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import Badge from '../components/Badge.svelte';
	import Input from '../controls/Input.svelte';

	interface Props {
		rows: TalkRow[];
		/** The one that is open. */
		active?: string;
		search?: string;
		searchLabel: string;
		empty: string;
		onopen: (id: string) => void;
		/** The choice of lists, like a `SegmentedControl` with `fill`. */
		choice?: Snippet;
	}
	let {
		rows,
		active,
		search = $bindable(''),
		searchLabel,
		empty,
		onopen,
		choice
	}: Props = $props();
</script>

<div class="flex min-h-0 flex-1 flex-col gap-2">
	{@render choice?.()}
	<div class="relative shrink-0">
		<SearchIcon
			class="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			type="search"
			bind:value={search}
			aria-label={searchLabel}
			placeholder={searchLabel}
			class="ps-8"
		/>
	</div>
	{#if rows.length === 0}
		<p class="m-0 text-muted-foreground">{empty}</p>
	{:else}
		<ul class="m-0 flex min-h-0 flex-1 list-none flex-col gap-px overflow-y-auto p-0">
			{#each rows as row (row.id)}
				<li>
					<button
						type="button"
						class={[
							'flex w-full cursor-pointer items-start gap-2.5 rounded-md border-0 bg-transparent px-2 py-1.5 text-start text-foreground hover:bg-(--miral-hover)',
							active === row.id && 'bg-(--miral-selected)'
						]}
						aria-current={active === row.id ? 'true' : undefined}
						onclick={() => onopen(row.id)}
					>
						<row.icon class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
						<span class="flex min-w-0 flex-1 flex-col">
							<span class="flex items-baseline gap-2">
								<strong class="min-w-0 flex-1 truncate">{row.title}</strong>
								<span class="shrink-0 text-muted-foreground tabular-nums">{row.wait}</span>
							</span>
							<span class="flex items-baseline gap-1.5 text-muted-foreground">
								<span class="shrink-0">{row.who}</span>
								{#if row.last}<span class="min-w-0 flex-1 truncate">{row.last}</span>{:else}<span
										class="flex-1"
									></span>{/if}
								{#if row.quiet}<span class="shrink-0 opacity-70">{row.quiet}</span>{/if}
								{#if row.badge}<Badge>{row.badge}</Badge>{/if}
							</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>
