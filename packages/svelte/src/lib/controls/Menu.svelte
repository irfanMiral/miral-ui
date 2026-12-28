<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import { Menu as Root, MenuContent, MenuTrigger } from '@ui-sdk/svelte/menu';

	import MenuItems from './MenuItems.svelte';

	interface Item {
		value: string;
		label: string;
		disabled?: boolean;
	}

	interface Props {
		items: Item[];
		/** The button text; leave it out for a button that is only an `icon`. */
		children?: Snippet;
		/** Makes it an icon button, like the ones beside it; `aria-label` says what it is. */
		icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		/** Runs the chosen command. Return a promise to keep the item pending. */
		onAction: (value: string) => unknown;
		'aria-label'?: string;
		/** Looks switched on, like a filter that is in use. */
		pressed?: boolean;
	}

	const {
		items,
		children,
		icon: Icon,
		onAction,
		'aria-label': ariaLabel,
		pressed
	}: Props = $props();
</script>

<Root onAction={(value: string) => onAction(value)}>
	<MenuTrigger
		aria-label={ariaLabel}
		aria-pressed={pressed}
		title={Icon ? ariaLabel : undefined}
		class={Icon ? 'miral-iconbutton' : undefined}
	>
		{#if Icon}<Icon aria-hidden="true" />{:else}{@render children?.()}{/if}
	</MenuTrigger>
	<MenuContent>
		<MenuItems
			specs={items.map(({ value, label, disabled }) => ({ id: value, label, disabled }))}
			onaction={(value) => onAction(value)}
		/>
	</MenuContent>
</Root>
