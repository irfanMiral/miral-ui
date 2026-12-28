<script lang="ts">
	import { getWorkbench } from '../kernel/workbench.svelte';
	import { formatTime } from '../kernel/time.svelte';

	interface Props {
		empty: string;
		/** Show only this kind (Problems shows errors). */
		only?: 'success' | 'error' | 'info';
		/** Show everything but this kind (Output is what is not an error). */
		except?: 'success' | 'error' | 'info';
	}

	const { empty, only, except }: Props = $props();
	const panel = getWorkbench().panel;
	const notices = $derived(
		panel.notices.filter(
			(n) =>
				(only ? n.kind === only : except ? n.kind !== except : true) &&
				n.text.toLowerCase().includes(panel.filter.trim().toLowerCase())
		)
	);

	// Showing the list is reading it, including what arrives while it is open.
	$effect(() => {
		if (panel.unread > 0) panel.markRead();
	});

	const time = (at: number) => formatTime(new Date(at).toISOString());
	const tone = { success: 'text-success', error: 'text-danger', info: 'text-muted-foreground' };
</script>

<div class="flex h-full flex-col">
	{#if notices.length === 0}
		<p class="p-3 text-muted-foreground">{empty}</p>
	{:else}
		<ul class="min-h-0 flex-1 divide-y divide-border/60 overflow-y-auto">
			{#each notices as notice (notice.id)}
				<li class="flex gap-3 px-3 py-1.5">
					<time class="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">
						{time(notice.at)}
					</time>
					<span class={tone[notice.kind]}>{notice.text}</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>
