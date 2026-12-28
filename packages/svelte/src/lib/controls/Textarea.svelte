<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Textarea as Root } from '@ui-sdk/svelte/textarea';

	// An interface, because a type of another file cannot be written into the package's type file.
	interface Props extends ComponentProps<typeof Root> {}

	let { value = $bindable(), ...rest }: Props = $props();
</script>

<Root bind:value {...rest} />
