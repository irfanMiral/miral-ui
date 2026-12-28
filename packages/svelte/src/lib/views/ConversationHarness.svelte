<script lang="ts">
	import Composer from './Composer.svelte';
	import Messages from './Messages.svelte';
	import RecordView from './RecordView.svelte';

	const { onsend, onnote }: Record<'onsend' | 'onnote', (text: string) => Promise<void>> = $props();
</script>

<RecordView
	title="Late parcel"
	facts={[{ label: 'Order', value: '1042', href: '#order' }]}
	asideLabel="Order"
>
	<Messages
		label="Conversation"
		messages={[
			{ id: '1', author: 'Ada', at: 'Monday', text: 'Where is it?' },
			{ id: '2', author: 'Shop', at: 'Today', text: 'On its way.', own: true },
			{
				id: 'n',
				author: 'Bob',
				at: 'Today',
				lead: 'Team only',
				text: 'Paid twice',
				own: true,
				aside: true
			},
			{ id: '3', author: 'Eve', at: 'Now', text: 'closed it', note: true }
		]}
	/>
	{#snippet aside()}
		<p>Two lamps</p>
		<label>Taken by <input value="Eve" /></label>
	{/snippet}
	{#snippet foot()}
		<Composer
			label="Your answer"
			send="Send"
			{onsend}
			aside={{ label: 'Note', onsend: onnote }}
			errorText={() => 'Not sent.'}
		/>
	{/snippet}
</RecordView>
