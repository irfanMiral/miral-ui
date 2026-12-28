<script lang="ts">
	import RecordView from './RecordView.svelte';

	interface Props {
		close: () => void;
		note: () => void;
		/** Stands in a pane and is higher than it. */
		tall?: boolean;
	}
	const { close, note, tall }: Props = $props();
</script>

{#snippet record()}
	<RecordView
		title="Northwind Cafe"
		facts={[
			{ label: 'Plan', value: 'Pro' },
			{
				label: 'Account',
				value: 'A bank account with a very long name TR00 0000 0000 0000 0000 0000 00'
			},
			{ label: 'Reference', value: '' }
		]}
		cancelLabel="Keep it"
		actionsLabel="Actions"
		actions={[
			{ id: 'note', label: 'Add note', run: note },
			{
				id: 'close',
				label: 'Close account',
				danger: true,
				confirm: 'Closes the account for good.',
				run: close
			}
		]}
	>
		{#if tall}<div style:height="2000px">Long</div>{/if}
	</RecordView>
{/snippet}

{#if tall}
	<div class="miral-page p-4" style:height="300px" style:overflow="auto">{@render record()}</div>
{:else}{@render record()}{/if}
