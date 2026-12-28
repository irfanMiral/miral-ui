<script lang="ts">
	import { Badge, Composer, List, Messages, RecordView, Section, Text, type Said } from '../lib';

	let messages = $state<Said[]>([
		{
			id: '1',
			author: 'Ada Lind',
			at: 'Monday 09:12',
			text: 'My order says delivered, but nothing came.'
		},
		{
			id: '2',
			author: 'You',
			at: 'Monday 09:40',
			text: 'Sorry about that. We are asking the carrier.',
			own: true
		},
		{ id: '3', author: 'Ada Lind', at: 'Today 08:03', text: 'Any news?' }
	]);
</script>

<RecordView
	title="Ada Lind"
	facts={[{ label: 'Order', value: '1042', href: '/list' }]}
	actions={[
		{
			id: 'later',
			label: 'Remind me',
			run: () => {},
			choices: [
				{ id: 'day', label: 'Tomorrow', run: () => {} },
				{ id: 'week', label: 'Next week', run: () => {} }
			]
		}
	]}
	asideLabel="Order"
>
	{#snippet badge()}<Badge tone="warning">Waiting</Badge>{/snippet}
	<Messages {messages} label="Conversation" />
	{#snippet aside()}
		<Section title="Order 1042">
			<List items={['Lamp', 'Two bulbs']} itemKey={(item) => item}>
				{#snippet children(item)}<Text>{item}</Text>{/snippet}
			</List>
		</Section>
	{/snippet}
	{#snippet foot()}
		<Composer
			label="Write an answer"
			send="Send"
			hint="Ada gets it by email"
			errorText={String}
			onsend={async (text) => {
				messages.push({ id: crypto.randomUUID(), author: 'You', at: 'Now', text, own: true });
			}}
		/>
	{/snippet}
</RecordView>
