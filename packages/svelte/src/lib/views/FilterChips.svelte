<script lang="ts">
	import { XIcon } from '@lucide/svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { SvelteMap } from 'svelte/reactivity';
	import IconButton from '../components/IconButton.svelte';
	import { filterText } from './filter-values';
	import type { FilterLabels, ListFilter } from './types';

	interface Props {
		filters: ListFilter[];
		chosen: Record<string, string>;
		labels: FilterLabels;
		onchange: (next: Record<string, string>) => void;
	}
	const { filters, chosen, labels, onchange }: Props = $props();

	// A day has no zone: it is written as the day it is, wherever the reader sits.
	const day = (text: string) =>
		new Date(`${text}T00:00:00Z`).toLocaleDateString(document.documentElement.lang || undefined, {
			timeZone: 'UTC',
			dateStyle: 'medium'
		});
	const names = new SvelteMap<string, string>();
	const nameKey = (filter: ListFilter) => `${filter.name}=${chosen[filter.name]}`;
	$effect(() => {
		for (const filter of filters) {
			const value = chosen[filter.name];
			const key = nameKey(filter);
			if (filter.kind !== 'lookup' || !value || names.has(key)) continue;
			void Promise.resolve(filter.source.name(value)).then(
				(name) => names.set(key, name),
				() => undefined
			);
		}
	});
	const set = $derived(
		filters
			.map((filter) => ({
				name: filter.name,
				text: filterText(filter, chosen[filter.name] ?? '', day, names.get(nameKey(filter)))
			}))
			.filter(({ text }) => text)
	);
</script>

{#if set.length > 0}
	<ul class="miral-filterchips" aria-label={labels.label}>
		{#each set as { name, text } (name)}
			<li>
				<span>{text}</span>
				<IconButton
					icon={XIcon}
					label={labels.remove(text)}
					size="xs"
					onclick={() => onchange({ [name]: '' })}
				/>
			</li>
		{/each}
		{#if set.length > 1}
			<li data-plain>
				<Button
					type="button"
					data-variant="ghost"
					onclick={() => onchange(Object.fromEntries(set.map(({ name }) => [name, ''])))}
				>
					{labels.clear}
				</Button>
			</li>
		{/if}
	</ul>
{/if}
