<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { Textarea as Root } from '@ui-sdk/svelte/textarea';

	let { value = $bindable(), ...rest }: ComponentProps<typeof Root> = $props();
</script>

<Root bind:value {...rest} />
