<script lang="ts">
	import type { RecordFact } from './types';

	const { facts, class: className }: { facts: RecordFact[]; class?: string } = $props();

	/** What is not known says nothing, so it takes no room. */
	const known = $derived(facts.filter((fact) => fact.value && fact.value !== '-'));
</script>

<!-- What there is to know about a record at a glance: the first card of its page. Each value stands
     under its label and wraps, so nothing is cut at any width. -->
{#if known.length}
	<dl
		class={[
			'miral-card m-0 grid min-w-0 [grid-template-columns:repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-x-6 gap-y-3',
			className
		]}
	>
		{#each known as fact, at (at)}
			<div class="min-w-0">
				<dt class="text-muted-foreground">{fact.label}</dt>
				<dd class="m-0 wrap-anywhere">
					{#if fact.href}<a class="underline-offset-4 hover:underline" href={fact.href}>
							{fact.value}
						</a>{:else}{fact.value}{/if}
				</dd>
			</div>
		{/each}
	</dl>
{/if}
