<script lang="ts">
	import { EllipsisVerticalIcon } from '@lucide/svelte';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import IconButton from '../components/IconButton.svelte';
	import type { RowAction } from './types';

	interface Props {
		actions: RowAction[];
		label?: string;
		onaction: (action: RowAction) => void;
	}
	const { actions, label = 'Actions', onaction }: Props = $props();
</script>

{#if actions.length > 0}
	<div role="gridcell" class="miral-cardtools" data-tools>
		{#if actions.length === 1}
			<IconButton
				icon={actions[0].icon}
				label={actions[0].label}
				onclick={() => onaction(actions[0])}
			/>
		{:else}
			<Menu
				onAction={(id: string) => {
					const action = actions.find((one) => one.id === id);
					if (action) onaction(action);
				}}
			>
				<MenuTrigger aria-label={label} title={label} class="miral-iconbutton">
					<EllipsisVerticalIcon aria-hidden="true" />
				</MenuTrigger>
				<MenuContent aria-label={label} align="end" class="min-w-44">
					{#each actions as { id, label, icon: Icon } (id)}
						<MenuItem value={id}>
							<Icon />
							{label}
						</MenuItem>
					{/each}
				</MenuContent>
			</Menu>
		{/if}
	</div>
{/if}
