<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Switch as Root, SwitchThumb } from '@ui-sdk/svelte/switch';

	type Props = Omit<ComponentProps<typeof Root>, 'children' | 'checked'> & {
		checked?: boolean;
		label?: string;
		children?: Snippet;
	};

	let { checked = $bindable(), label, children, ...rest }: Props = $props();
</script>

{#if label || children}
	<label class="miral-choice">
		<Root bind:checked {...rest}><SwitchThumb /></Root>
		{#if children}{@render children()}{:else}{label}{/if}
	</label>
{:else}
	<Root bind:checked {...rest}><SwitchThumb /></Root>
{/if}
