<script lang="ts">
	import {
		Progress,
		ProgressIndicator,
		ProgressLabel,
		ProgressTrack,
		ProgressValue
	} from '@ui-sdk/svelte/progress';

	interface Props {
		/** How far it is, up to `max`. Left out while nobody knows: the bar then keeps moving. */
		value?: number | null;
		max?: number;
		/** Names it. Without a visible name, pass `aria-label`. */
		label?: string;
		/** Replaces the percentage, like `3 of 12`. */
		text?: string;
		/** `steps` draws one piece per unit of `max`, like the steps of a setup. */
		shape?: 'bar' | 'ring' | 'steps';
		tone?: 'primary' | 'success' | 'warning' | 'danger';
		size?: 'sm' | 'md' | 'lg';
		/** Moving stripes, for work that is going on right now. */
		striped?: boolean;
		/** Leaves the bar alone, without the name and the figure above it. */
		bare?: boolean;
		'aria-label'?: string;
	}

	const {
		value = null,
		max = 100,
		label,
		text,
		shape = 'bar',
		tone = 'primary',
		size = 'md',
		striped = false,
		bare = false,
		'aria-label': ariaLabel
	}: Props = $props();

	const share = $derived(value === null ? 25 : (Math.min(Math.max(value, 0), max) / max) * 100);
</script>

<Progress
	{value}
	{max}
	format={text === undefined ? undefined : () => text}
	aria-label={bare || !label ? (ariaLabel ?? label) : undefined}
	class="miral-progress"
	data-shape={shape}
	data-tone={tone}
	data-size={size}
	data-striped={striped || undefined}
>
	{#if label && !bare}<ProgressLabel>{label}</ProgressLabel>{/if}
	{#if !bare && value !== null}<ProgressValue />{/if}
	{#if shape === 'ring'}
		<svg viewBox="0 0 36 36" aria-hidden="true">
			<circle cx="18" cy="18" r="15.5" data-ground />
			<circle cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray="{share} 100" data-fill />
		</svg>
	{:else if shape === 'steps'}
		<div class="miral-progress-steps" aria-hidden="true">
			{#each { length: max }, step (step)}
				<span data-done={value !== null && step < value ? '' : undefined}></span>
			{/each}
		</div>
	{:else}
		<ProgressTrack><ProgressIndicator /></ProgressTrack>
	{/if}
</Progress>
