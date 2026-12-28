<script lang="ts">
	import {
		Badge,
		Composer,
		List,
		Menu,
		Messages,
		RecordView,
		Section,
		Text,
		TreePane,
		type Said
	} from '../lib';

	let search = $state('');
	let expanded = $state(['open']);
	let mine = $state(false);
	const threads = [
		{
			id: 'open',
			label: 'Open',
			badge: 2,
			children: [
				{ id: 'late', label: 'Late parcel', badge: '1d', strong: true },
				{ id: 'broken', label: 'Broken lamp', badge: '3h' }
			]
		},
		{
			id: 'done',
			label: 'Closed',
			badge: 1,
			children: [{ id: 'old', label: 'Wrong size', badge: '9d' }]
		}
	];
	const shown = $derived(
		threads.map((one) => ({
			...one,
			children: one.children.filter((row) => row.label.toLowerCase().includes(search.toLowerCase()))
		}))
	);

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
		<Section title="Threads">
			<Menu
				items={[{ value: 'mine', label: mine ? 'Everybody' : 'Mine' }]}
				aria-label="Filter"
				pressed={mine}
				onAction={() => (mine = !mine)}
			>
				Filter
			</Menu>
			<div class="flex h-56 flex-col gap-2">
				<TreePane
					label="Threads"
					searchLabel="Search threads"
					items={shown}
					bind:search
					bind:expanded
					empty={shown.every((one) => !one.children.length) ? 'Nothing found' : undefined}
				/>
			</div>
		</Section>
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
