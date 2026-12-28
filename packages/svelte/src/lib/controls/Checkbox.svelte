<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<HTMLInputAttributes, 'type' | 'checked' | 'children' | 'class'> & {
		checked?: boolean | 'indeterminate';
		/** Text beside the box. Without it, pass `aria-label`. */
		label?: string;
		children?: Snippet;
		class?: string;
		onCheckedChange?: (checked: boolean) => void;
	};

	let {
		checked = $bindable(false),
		label,
		children,
		class: className,
		onCheckedChange,
		...rest
	}: Props = $props();
</script>

{#snippet box(own?: string)}
	<input
		{...rest}
		type="checkbox"
		data-slot="checkbox"
		class={own}
		indeterminate={checked === 'indeterminate'}
		bind:checked={
			() => checked === true,
			(on) => {
				checked = on;
				onCheckedChange?.(on);
			}
		}
	/>
{/snippet}

{#if label || children}
	<label class={['miral-choice', className]}>
		{@render box()}
		{#if children}{@render children()}{:else}{label}{/if}
	</label>
{:else}
	{@render box(className)}
{/if}
