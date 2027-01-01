<script lang="ts">
	import {
		Panes,
		CodeBlock,
		Columns,
		FilePicker,
		PanelList,
		PictureGrid,
		PrintSheet,
		QrGrid,
		toast,
		DefList,
		List,
		Message,
		PageView,
		Inline,
		Section,
		Split,
		Stack,
		Text,
		Button
	} from '../lib';

	const receipt = '2 x Coffee     7.00\n1 x Cake       4.50\nTotal         11.50';
	let paper = $state<ReturnType<typeof PrintSheet>>();
	let search = $state('');
	const modules = $derived(
		[
			{ id: 'orders', label: 'Orders', hint: 'Sell and take payments' },
			{ id: 'stock', label: 'Stock', hint: 'Know what is left' }
		].filter((item) => item.label.toLowerCase().includes(search.toLowerCase()))
	);
	const visits = [
		{ id: 'a', who: 'Ada Lovelace', when: 'Monday', amount: '€ 120.00' },
		{ id: 'b', who: 'Alan Turing', when: 'Tuesday', amount: '€ 48.50' }
	];
	let pictures = $state([
		{ id: 'a', alt: 'Front', text: 'Front', badge: 'Cover' },
		{ id: 'b', alt: 'Side', text: 'Side' },
		{ id: 'c', alt: 'Detail', text: 'Detail' },
		{ id: 'd', alt: 'Back', text: 'Back' },
		{ id: 'e', alt: 'Label', text: 'Label' }
	]);
	function reorderPictures(ids: string[]) {
		const byId = new Map(pictures.map((item) => [item.id, item]));
		pictures = ids.flatMap((id) => {
			const item = byId.get(id);
			return item ? [item] : [];
		});
	}
</script>

<PageView title="Layout and text">
	<Split>
		<Section title="Section and list" hint="A section draws its own card.">
			<List items={visits} itemKey={(visit) => visit.id} label="Visits">
				{#snippet children(visit)}
					<Text strong>{visit.who}</Text><Text tone="muted">{visit.when}</Text>
				{/snippet}
				{#snippet end(visit)}{visit.amount}{/snippet}
			</List>
			<DefList
				layout="sums"
				items={[
					{ label: 'Net', value: '€ 141.60' },
					{ label: 'Total', value: '€ 168.50', strong: true }
				]}
			/>
			<Section title="Section inside a section" hint="It lies flat: never a card on a card.">
				<Inline><Button>One</Button><Button>Two</Button></Inline>
			</Section>
		</Section>
		<Section title="Messages">
			<Message text="The price must be a number." />
			<Message tone="success" text="The payment arrived." />
			<Message tone="info" text="Prices include tax." />
		</Section>
		<Columns>
			<Section title="Pictures and files">
				<PictureGrid items={pictures} label="Pictures" lead onreorder={reorderPictures} />
				<FilePicker label="Choose a file" showName onpick={(file) => toast(file.name)} />
			</Section>
			<Panes
				panes={[
					{ id: 'one', label: 'Variants' },
					{ id: 'two', label: 'Description' }
				]}
			>
				{#snippet panel(id)}<Text>{id === 'one' ? 'Sizes and prices' : 'Long text'}</Text>{/snippet}
			</Panes>
			<Section title="Code block">
				<CodeBlock text={receipt} />
			</Section>
			<Section title="Codes to print">
				{#snippet actions()}<Button onclick={() => paper?.print()}>Print</Button>{/snippet}
				<PrintSheet bind:this={paper}>
					<QrGrid
						items={[
							{ id: '1', value: 'https://example.com/t/1', title: 'Table 1', text: 'Garden' },
							{ id: '2', value: 'https://example.com/t/2', title: 'Table 2', text: 'Garden' }
						]}
					/>
				</PrintSheet>
			</Section>
		</Columns>
		<div class="flex h-64 max-w-xs flex-col">
			<PanelList
				bind:search
				searchLabel="Search modules"
				empty="Nothing found"
				groups={[{ id: 'on', label: 'Enabled', items: modules }]}
				active="orders"
				onopen={(id) => toast(id)}
			/>
		</div>
		{#snippet aside()}
			<Section title="Text" hint="Beside the main part, or under it in a narrow pane.">
				<Stack gap="tight">
					<Text strong>Strong</Text>
					<Text tone="muted">Muted</Text>
					<Text tone="danger" numeric>-12.00</Text>
					<Text code>sk_live_51H8</Text>
				</Stack>
			</Section>
		{/snippet}
	</Split>
</PageView>
