<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { DateInput as Root } from '@ui-sdk/svelte/date-input';

	// An interface, because a type of another file cannot be written into the package's type file.
	interface Props extends ComponentProps<typeof Root> {}

	let { value = $bindable(null), ...rest }: Props = $props();
</script>

<Root bind:value {...rest} />
