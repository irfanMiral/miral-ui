<script lang="ts">
	import {
		Button,
		Field,
		FileManager,
		PageView,
		PictureAdd,
		PictureInput,
		Section,
		type FileItem
	} from '../lib';
	import { demoFiles } from './files-demo';

	const source = demoFiles();
	let manager = $state<FileManager>();
	let added = $state<string[]>([]);
	let details = $state<FileItem[]>([]);
	let picture = $state('');
	let picked = $state<FileItem[]>([]);
</script>

<PageView title="Files">
	{#snippet actions()}
		<Button variant="primary" onclick={() => manager?.upload()}>{source.labels.upload}</Button>
	{/snippet}
	<Section title="File manager">
		<div
			class="grid [grid-template-columns:minmax(0,1fr)] gap-3 @4xl:[grid-template-columns:minmax(0,1fr)_14rem]"
		>
			<FileManager
				bind:this={manager}
				{source}
				folder="products"
				showUpload={false}
				onselect={(items) => (details = items)}
			/>
			<p class="m-0 text-sm text-muted-foreground" aria-live="polite">
				{#if details.length === 1}
					{details[0].name}, {details[0].width
						? `${details[0].width} by ${details[0].height}`
						: details[0].kind}
				{:else if details.length}
					{details.length} selected
				{:else}
					Nothing selected
				{/if}
			</p>
		</div>
	</Section>
	<Section title="Pick files">
		<FileManager
			{source}
			folder="products"
			mode="pick"
			multiple
			onpick={(items) => (picked = items)}
		/>
		<p class="m-0 text-sm text-muted-foreground">
			Picked: {picked.map((one) => one.name).join(', ') || 'none'}
		</p>
	</Section>
	<Section title="Picture field with folders">
		<Field label="Picture">
			<PictureInput
				label="Picture"
				source={{
					...source,
					labels: { ...source.labels, choose: 'Choose a picture', change: 'Change' }
				}}
				bind:value={picture}
			/>
		</Field>
	</Section>
	<Section title="Adding pictures">
		<PictureAdd
			labels={{
				add: 'Add',
				drop: 'Drop files here or press Add',
				upload: 'Upload',
				fromFiles: 'From files',
				byLink: 'By link',
				address: 'Address',
				apply: 'Use',
				close: 'Close'
			}}
			accept="image/*"
			onfile={(file) => (added = [...added, file.name])}
			onlink={(address) => (added = [...added, address])}
		/>
		<p class="m-0 text-sm text-muted-foreground">Added: {added.join(', ') || 'none'}</p>
	</Section>
</PageView>
