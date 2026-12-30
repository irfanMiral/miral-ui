<script lang="ts" generics="T">
	import { ArrowDownIcon, ArrowUpIcon, Columns3Icon, PinIcon } from '@lucide/svelte';
	import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/svelte/popover';
	import IconButton from '../components/IconButton.svelte';
	import Checkbox from '../controls/Checkbox.svelte';
	import type { ListColumns } from './list-columns.svelte';

	interface Props {
		columns: ListColumns<T>;
		label: string;
		reset: string;
	}

	const { columns, label, reset }: Props = $props();
	const words = $derived(columns.words);
	const choices = $derived(
		words ? columns.all : columns.all.filter(({ id }) => columns.mayHide(id))
	);
</script>

{#if choices.length > 0}
	<Popover>
		<PopoverTrigger aria-label={label} title={label} class="miral-iconbutton">
			<Columns3Icon aria-hidden="true" />
		</PopoverTrigger>
		<PopoverContent class={[words ? 'w-72' : 'w-56', 'gap-1 p-2']}>
			<PopoverTitle class="px-1 pb-1 text-xs text-muted-foreground">
				{label}
			</PopoverTitle>
			{#each choices as { id, header } (id)}
				<div class="flex items-center rounded hover:bg-hover">
					<Checkbox
						class="min-w-0 flex-1 p-1"
						label={header}
						checked={!columns.isHidden(id)}
						disabled={!columns.mayHide(id)}
						onCheckedChange={() => columns.toggle(id)}
					/>
					{#if words}
						{const up = $derived(columns.step(id, 'before', columns.all))}
						{const down = $derived(columns.step(id, 'after', columns.all))}
						<IconButton
							size="xs"
							icon={ArrowUpIcon}
							label={`${words.earlier}: ${header}`}
							disabled={!up}
							onclick={up}
						/>
						<IconButton
							size="xs"
							icon={ArrowDownIcon}
							label={`${words.later}: ${header}`}
							disabled={!down}
							onclick={down}
						/>
						<IconButton
							size="xs"
							icon={PinIcon}
							label={`${words.pin}: ${header}`}
							class="miral-pin"
							pressed={columns.isPinned(id)}
							onclick={() => columns.togglePin(id)}
						/>
					{/if}
				</div>
			{/each}
			{#if columns.changed}
				<button
					type="button"
					class="mt-1 rounded px-1 py-1 text-start text-xs text-muted-foreground hover:bg-hover hover:text-foreground"
					onclick={() => columns.reset()}
				>
					{reset}
				</button>
			{/if}
		</PopoverContent>
	</Popover>
{/if}
