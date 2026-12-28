<!-- What was said, oldest first: theirs at the start edge, ours at the end edge. The newest stays in sight. -->
<script lang="ts">
	import type { Said } from './types';

	interface Props {
		messages: Said[];
		/** Names the list for screen readers. */
		label: string;
	}
	const { messages, label }: Props = $props();

	let end: HTMLElement | undefined = $state();
	$effect(() => {
		if (messages.length > 1) end?.scrollIntoView({ block: 'nearest' });
	});
</script>

<ol class="flex flex-col gap-4" aria-label={label}>
	{#each messages as one (one.id)}
		{#if one.note}
			<li class="text-center text-xs wrap-anywhere text-muted-foreground">
				<span class="font-medium text-foreground">{one.author}</span>
				<span>{one.text}</span>
				<span class="ms-1">{one.at}</span>
			</li>
		{:else}
			<li
				class={['flex max-w-[85%] flex-col gap-1', one.own ? 'items-end self-end' : 'self-start']}
			>
				<p class="flex flex-wrap gap-x-2 px-1 text-xs text-muted-foreground">
					<span class="font-medium text-foreground">{one.author}</span>
					<span>{one.at}</span>
				</p>
				<div
					class={[
						'rounded-xl px-3.5 py-2.5 wrap-anywhere',
						one.own ? 'rounded-ee-sm' : 'rounded-ss-sm',
						one.aside ? 'bg-warning/15' : one.own ? 'bg-primary/15' : 'bg-surface'
					]}
				>
					{#if one.lead}<p class={['mb-1', one.aside && 'text-xs font-medium']}>{one.lead}</p>{/if}
					<p class="whitespace-pre-line">{one.text}</p>
				</div>
				{#if one.action}
					<button
						type="button"
						class="px-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
						onclick={one.action.run}
					>
						{one.action.label}
					</button>
				{/if}
			</li>
		{/if}
	{/each}
</ol>
<div bind:this={end}></div>
