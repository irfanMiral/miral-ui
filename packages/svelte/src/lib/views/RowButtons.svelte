<script lang="ts">
	import { EllipsisIcon } from '@lucide/svelte';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import IconButton from '../components/IconButton.svelte';
	import type { RowAction } from './types';

	/** The most controls a pointed-at row shows: with more actions, two buttons and the "..." menu. */
	const MOST = 3;

	interface Props {
		actions: RowAction[];
		label?: string;
		onaction: (action: RowAction) => void;
	}
	const { actions, label = 'Actions', onaction }: Props = $props();

	// The ones marked primary first (in their order), else the first ones; two buttons, then "..." with the rest.
	const split = $derived.by(() => {
		if (actions.length <= MOST) return { shown: actions, rest: [] as RowAction[] };
		const room = MOST - 1;
		const marked = actions.filter((one) => one.primary);
		const chosen = marked.slice(0, room);
		for (const one of actions) if (chosen.length < room && !chosen.includes(one)) chosen.push(one);
		return {
			shown: actions.filter((one) => chosen.includes(one)),
			rest: actions.filter((one) => !chosen.includes(one))
		};
	});
</script>

{#each split.shown as action (action.id)}
	<IconButton icon={action.icon} label={action.label} onclick={() => onaction(action)} />
{/each}
{#if split.rest.length > 0}
	<Menu
		onAction={(id: string) => {
			const action = split.rest.find((one) => one.id === id);
			if (action) onaction(action);
		}}
	>
		<MenuTrigger aria-label={label} title={label} class="miral-iconbutton">
			<EllipsisIcon aria-hidden="true" />
		</MenuTrigger>
		<MenuContent aria-label={label} align="end" class="min-w-44">
			{#each split.rest as { id, label, icon: Icon } (id)}
				<MenuItem value={id}>
					<Icon />
					{label}
				</MenuItem>
			{/each}
		</MenuContent>
	</Menu>
{/if}
