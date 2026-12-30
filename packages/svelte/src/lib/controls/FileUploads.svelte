<script lang="ts">
	import Button from './Button.svelte';
	import type { FileLabels } from './file-types';
	import Progress from './Progress.svelte';
	import type { Upload } from './file-uploads.svelte';

	interface Props {
		uploads: Upload[];
		labels: FileLabels;
		onretry: (id: number) => void;
		ondismiss: (id: number) => void;
	}
	const { uploads, labels, onretry, ondismiss }: Props = $props();
</script>

<ul class="miral-files-uploads" aria-label={labels.upload}>
	{#each uploads as one (one.id)}
		{const percent = $derived(Math.round(one.done * 100))}
		<li>
			{#if one.state === 'failed'}
				<span role="alert" class="truncate text-danger">
					{labels.failed}: {one.file.name}. {one.problem}
				</span>
				<Button type="button" data-variant="outline" onclick={() => onretry(one.id)}>
					{labels.retry}
				</Button>
				<Button type="button" data-variant="ghost" onclick={() => ondismiss(one.id)}>
					{labels.dismiss}
				</Button>
			{:else}
				<span class="truncate">{one.file.name}</span>
				<div class="w-40">
					<Progress
						bare
						size="sm"
						value={percent}
						aria-label={labels.uploading(one.file.name, percent)}
					/>
				</div>
			{/if}
		</li>
	{/each}
</ul>
