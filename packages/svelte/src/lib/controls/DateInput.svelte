<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { DateInput as Root } from '@ui-sdk/svelte/date-input';

	let { value = $bindable(null), ...rest }: ComponentProps<typeof Root> = $props();
</script>

<Root bind:value {...rest} />
