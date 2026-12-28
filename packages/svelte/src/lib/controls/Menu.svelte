<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu as Root, MenuContent, MenuTrigger } from '@ui-sdk/svelte/menu';

	import MenuItems from './MenuItems.svelte';

	interface Item {
		value: string;
		label: string;
		disabled?: boolean;
	}

	interface Props {
		items: Item[];
		/** The button text. */
		children: Snippet;
		/** Runs the chosen command. Return a promise to keep the item pending. */
		onAction: (value: string) => unknown;
		'aria-label'?: string;
		/** Looks switched on, like a filter that is in use. */
		pressed?: boolean;
	}

	const { items, children, onAction, 'aria-label': ariaLabel, pressed }: Props = $props();
</script>

<Root onAction={(value: string) => onAction(value)}>
	<MenuTrigger aria-label={ariaLabel} aria-pressed={pressed}>{@render children()}</MenuTrigger>
	<MenuContent>
		<MenuItems
			specs={items.map(({ value, label, disabled }) => ({ id: value, label, disabled }))}
			onaction={(value) => onAction(value)}
		/>
	</MenuContent>
</Root>
