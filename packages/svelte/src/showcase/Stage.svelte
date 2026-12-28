<script lang="ts">
	import { Button, Field, Input, Section, StageView } from '../lib';

	let page = $state('/layout');
</script>

<StageView
	title="Work and stage"
	src={page}
	stageLabel="The page being worked on"
	sizesLabel="Screen"
	sizes={[
		{ value: 'desktop', label: 'Desktop', width: 1280 },
		{ value: 'tablet', label: 'Tablet', width: 820 },
		{ value: 'phone', label: 'Phone', width: 390 }
	]}
>
	{#snippet actions()}<Button>Publish</Button>{/snippet}
	{#snippet side()}
		<Section title="Page">
			<Field label="Address">
				<Input value={page} onchange={(event) => (page = event.currentTarget.value)} />
			</Field>
		</Section>
	{/snippet}
</StageView>
