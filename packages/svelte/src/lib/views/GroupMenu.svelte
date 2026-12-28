<script lang="ts">
	import { CheckIcon, LayersIcon } from '@lucide/svelte';
	import {
		Menu,
		MenuContent,
		MenuItemIndicator,
		MenuRadioGroup,
		MenuRadioItem,
		MenuTrigger
	} from '@ui-sdk/svelte/menu';

	interface Props {
		label: string;
		none: string;
		columns: { id: string; header: string }[];
		/** The column the rows are grouped by, or ''. */
		value: string;
		onchange: (id: string) => void;
	}
	const { label, none, columns, value, onchange }: Props = $props();

	// A menu entry needs a value, so "not grouped" cannot be the empty one.
	const NONE = '-';
	const active = $derived(columns.find(({ id }) => id === value)?.header);
	const choices = $derived([{ id: NONE, header: none }, ...columns]);
</script>

<Menu>
	<MenuTrigger
		aria-label={active ? `${label}: ${active}` : label}
		title={label}
		class={['miral-iconbutton', active && 'w-auto! gap-1 px-1.5!']}
	>
		<LayersIcon aria-hidden="true" />
		{#if active}<span class="max-w-28 truncate text-xs text-foreground">{active}</span>{/if}
	</MenuTrigger>
	<MenuContent aria-label={label} class="min-w-44">
		<MenuRadioGroup
			value={active ? value : NONE}
			onValueChange={(id) => onchange(id === NONE ? '' : String(id))}
		>
			{#each choices as { id, header } (id)}
				<MenuRadioItem value={id} closeOnSelect>
					<MenuItemIndicator><CheckIcon aria-hidden="true" /></MenuItemIndicator>
					{header}
				</MenuRadioItem>
			{/each}
		</MenuRadioGroup>
	</MenuContent>
</Menu>
