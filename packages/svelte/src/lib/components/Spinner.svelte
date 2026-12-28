<script lang="ts">
	interface Props {
		/** Accessible name announced to screen readers. */
		label?: string;
		class?: string;
	}

	const { label = 'Loading', class: className }: Props = $props();
</script>

<!-- It turns at once and shows a moment later, so a fast answer never makes it flash. -->
<svg
	role="status"
	aria-label={label}
	viewBox="0 0 24 24"
	fill="none"
	class={['miral-spinner size-4', className]}
>
	<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
	<path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
</svg>
