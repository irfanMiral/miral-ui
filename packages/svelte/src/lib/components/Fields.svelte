<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `Field`s. */
		children: Snippet;
		/** The fields share the whole width, however few they are (a dialog with two). */
		fill?: boolean;
	}

	const { children, fill = false }: Props = $props();
</script>

<!-- Fields next to each other as a form places them: as many as fit, labels, controls and hints each
     on one line. For fields outside a `FormView`. -->
<div class="miral-fieldroom">
	<div class="miral-fields" data-fill={fill || undefined}>{@render children()}</div>
</div>
