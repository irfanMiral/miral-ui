<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Field as Root, FieldDescription, FieldError, FieldLabel } from '@ui-sdk/svelte/field';

	type Props = Omit<ComponentProps<typeof Root>, 'children' | 'invalid'> & {
		/** With a label the field lays out label, control, hint and error itself. Without, compose the parts. */
		label?: string;
		hint?: string;
		/** Server or form error. Setting it marks the control invalid and links the text to it. */
		error?: string;
		children: Snippet;
	};

	let { label, hint, error, children, ...rest }: Props = $props();
</script>

<Root invalid={error ? true : undefined} {...rest}>
	{#if label}<FieldLabel>{label}</FieldLabel>{/if}
	{@render children()}
	{#if hint}<FieldDescription>{hint}</FieldDescription>{/if}
	{#if error}<FieldError match={true}>{error}</FieldError>{/if}
</Root>
