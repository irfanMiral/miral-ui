<script lang="ts">
	import { CheckIcon, CircleAlertIcon, CircleOffIcon } from '@lucide/svelte';
	import Spinner from '../components/Spinner.svelte';
	import type { RowState } from './types';

	const { kind, text }: NonNullable<RowState['status']> = $props();
</script>

<div role="gridcell" data-status={kind} title={kind === 'error' ? undefined : text}>
	{#if kind === 'busy'}
		<Spinner label={text} />
	{:else if kind === 'saved'}
		<CheckIcon class="size-4" aria-hidden="true" />
		<span class="sr-only">{text}</span>
	{:else if kind === 'gone'}
		<span>
			<CircleOffIcon class="size-4" aria-hidden="true" />
			{text}
		</span>
	{:else}
		<span>
			<CircleAlertIcon class="size-4" aria-hidden="true" />
			{text}
		</span>
	{/if}
</div>
