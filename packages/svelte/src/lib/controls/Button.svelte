<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { Button as Root } from '@ui-sdk/svelte/button';
	import Spinner from '../components/Spinner.svelte';

	type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';

	type Props = Omit<
		ComponentProps<typeof Root>,
		'children' | 'render' | 'data-variant' | 'data-size'
	> & {
		/** primary is the one main action of a view; secondary is the default; link is a link inside
		 *  text, with no button padding. */
		variant?: Variant;
		/** Shows a spinner and blocks presses while an action runs. */
		loading?: boolean;
		/** Renders a link that looks like a button. */
		href?: string;
		children: Snippet;
	};

	const sdkVariant: Record<Variant, string | undefined> = {
		primary: 'solid',
		secondary: undefined,
		ghost: 'ghost',
		link: 'ghost',
		danger: 'destructive'
	};

	let {
		variant = 'secondary',
		loading = false,
		href,
		disabled = false,
		children,
		...rest
	}: Props = $props();

	const inactive = $derived(disabled || loading);
</script>

<!-- Its height comes from the place it stands in: see `--ui-spacing` in skin.css. -->
{#snippet content()}
	{#if loading}<Spinner />{/if}
	{@render children()}
{/snippet}

{#if href && !inactive}
	<Root data-variant={sdkVariant[variant]} data-link={variant === 'link' || undefined} {...rest}>
		{#snippet render({ props })}
			<a {...props} {href}>{@render content()}</a>
		{/snippet}
	</Root>
{:else}
	<Root
		data-variant={sdkVariant[variant]}
		data-link={variant === 'link' || undefined}
		disabled={Boolean(inactive)}
		aria-busy={loading ? true : undefined}
		{...rest}
	>
		{@render content()}
	</Root>
{/if}
