<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Input as Root } from '@ui-sdk/svelte/input';

	type Props = ComponentProps<typeof Root> & {
		/** A short field for an amount or a count: narrow, with the digits lined up at the end. */
		numeric?: boolean;
	};

	let { value = $bindable(), numeric = false, class: className, ...rest }: Props = $props();
</script>

<Root
	bind:value
	inputmode={numeric ? 'decimal' : undefined}
	class={[numeric && 'ms-auto w-28 text-end tabular-nums', className]}
	{...rest}
/>
