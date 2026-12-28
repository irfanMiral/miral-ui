<script lang="ts">
	import { BookmarkIcon, XIcon } from '@lucide/svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { Input } from '@ui-sdk/svelte/input';
	import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/svelte/popover';
	import IconButton from '../components/IconButton.svelte';
	import { personalStorage } from '../storage/settings';
	import type { SavedViewLabels } from './types';

	interface View {
		name: string;
		url: string;
	}
	interface Props {
		/** Where views are kept in this browser, per list. */
		storageKey: string;
		/** The address of the list as it is now: search, filters and sort. */
		current: string;
		labels: SavedViewLabels;
		onapply: (url: string) => void;
	}

	const { storageKey, current, labels, onapply }: Props = $props();

	let views = $state<View[]>([]);
	let name = $state('');
	$effect(() => {
		try {
			views = JSON.parse(personalStorage.getItem(storageKey) ?? '[]') as View[];
		} catch {
			views = [];
		}
	});
	function keep(next: View[]) {
		views = next;
		try {
			personalStorage.setItem(storageKey, JSON.stringify(next));
		} catch {
			// The views then last until the page closes.
		}
	}
	function save(event: SubmitEvent) {
		event.preventDefault();
		const clean = name.trim();
		if (!clean) return;
		keep([...views.filter((v) => v.name !== clean), { name: clean, url: current }]);
		name = '';
	}
	const active = $derived(views.find((v) => v.url === current)?.name);
</script>

<Popover>
	<PopoverTrigger
		aria-label={labels.label}
		title={active ? `${labels.label}: ${active}` : labels.label}
		class={['miral-iconbutton', active && 'w-auto! gap-1 px-1.5!']}
	>
		<BookmarkIcon aria-hidden="true" />
		{#if active}<span class="max-w-28 truncate text-xs text-foreground">{active}</span>{/if}
	</PopoverTrigger>
	<PopoverContent class="w-64 gap-1 p-2">
		<PopoverTitle class="px-1 pb-1 text-xs font-medium text-muted-foreground">
			{labels.label}
		</PopoverTitle>
		{#each views as view (view.name)}
			<div class="flex items-center rounded hover:bg-hover">
				<button
					type="button"
					class={[
						'min-w-0 flex-1 truncate rounded border-0 bg-transparent px-1 py-1 text-start text-inherit',
						view.name === active && 'font-medium'
					]}
					onclick={() => onapply(view.url)}
				>
					{view.name}
				</button>
				<IconButton
					icon={XIcon}
					label={labels.remove(view.name)}
					size="xs"
					onclick={() => keep(views.filter((v) => v !== view))}
				/>
			</div>
		{:else}
			<p class="px-1 py-1 text-xs text-muted-foreground">{labels.none}</p>
		{/each}
		<form class="mt-1 flex gap-1 border-t border-border pt-2" onsubmit={save}>
			<Input
				bind:value={name}
				placeholder={labels.name}
				aria-label={labels.name}
				class="min-w-0 flex-1"
			/>
			<Button type="submit" data-variant="outline" disabled={!name.trim()}>{labels.save}</Button>
		</form>
	</PopoverContent>
</Popover>
