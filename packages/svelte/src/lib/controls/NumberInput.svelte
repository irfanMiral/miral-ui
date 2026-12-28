<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import {
		NumberInput as Root,
		NumberInputControl,
		NumberInputDecrement,
		NumberInputGroup,
		NumberInputIncrement
	} from '@ui-sdk/svelte/number-input';

	type Props = ComponentProps<typeof Root> & {
		/** Show minus and plus buttons beside the field. */
		steppers?: boolean;
		'aria-label'?: string;
		decreaseLabel?: string;
		increaseLabel?: string;
	};

	let {
		value = $bindable(null),
		steppers = false,
		'aria-label': ariaLabel,
		decreaseLabel = '-',
		increaseLabel = '+',
		...rest
	}: Props = $props();
</script>

<Root bind:value {...rest}>
	<NumberInputGroup>
		{#if steppers}<NumberInputDecrement aria-label={decreaseLabel} />{/if}
		<NumberInputControl aria-label={ariaLabel} />
		{#if steppers}<NumberInputIncrement aria-label={increaseLabel} />{/if}
	</NumberInputGroup>
</Root>
