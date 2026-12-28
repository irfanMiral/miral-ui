<script lang="ts">
	import ImagePlusIcon from '@lucide/svelte/icons/image-plus';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/svelte/menu';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import Input from './Input.svelte';
	import type { PictureAddLabels } from './picture-types';

	interface Props {
		labels: PictureAddLabels;
		/** Accepted types, as in the `accept` attribute. */
		accept?: string;
		disabled?: boolean;
		/** A slim row for when pictures are already there: the drop target stays, the empty-state size goes. */
		compact?: boolean;
		/** A file from the device, picked or dropped. */
		onfile: (file: File) => unknown;
		/** An address typed in. */
		onlink: (address: string) => unknown;
		/** Without it there is no "from files" choice. */
		onfiles?: () => unknown;
	}

	const { labels, accept, disabled, compact = false, onfile, onlink, onfiles }: Props = $props();

	let input: HTMLInputElement | undefined = $state();
	let over = $state(false);
	let linking = $state(false);
	let address = $state('');

	const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes('Files') && !disabled;

	function choose(value: string) {
		if (value === 'upload') input?.click();
		else if (value === 'files') void onfiles?.();
		else {
			address = '';
			linking = true;
		}
	}

	function apply() {
		const text = address.trim();
		if (!text) return;
		linking = false;
		void onlink(text);
	}
</script>

<!-- One place to drop a file or press, and one Add with the ways to get a picture. -->
<div
	role="group"
	aria-label={labels.add}
	class={[
		'flex min-w-0 items-center rounded-ui border border-dashed border-border text-center',
		compact ? 'flex-row justify-center gap-3 px-3 py-2' : 'flex-col gap-3 px-4 py-6',
		over && 'bg-muted outline-2 outline-offset-2 outline-ring'
	]}
	ondragover={(event) => {
		if (!hasFile(event)) return;
		event.preventDefault();
		over = true;
	}}
	ondragleave={() => (over = false)}
	ondrop={(event) => {
		if (!hasFile(event)) return;
		event.preventDefault();
		over = false;
		for (const file of event.dataTransfer?.files ?? []) void onfile(file);
	}}
>
	{#if !compact}<ImagePlusIcon class="size-6 text-muted-foreground" aria-hidden="true" />{/if}
	<p class="m-0 text-muted-foreground">{labels.drop}</p>
	<input
		bind:this={input}
		type="file"
		hidden
		multiple
		{accept}
		onchange={(event) => {
			for (const file of event.currentTarget.files ?? []) void onfile(file);
			event.currentTarget.value = '';
		}}
	/>
	<Menu onAction={choose}>
		<!-- Quiet: orange belongs to the main action of the page. -->
		<MenuTrigger {disabled}>
			{labels.add}
			<ChevronDownIcon class="size-3.5" aria-hidden="true" />
		</MenuTrigger>
		<MenuContent>
			<MenuItem value="upload">{labels.upload}</MenuItem>
			{#if onfiles}<MenuItem value="files">{labels.fromFiles}</MenuItem>{/if}
			<MenuItem value="link">{labels.byLink}</MenuItem>
		</MenuContent>
	</Menu>
</div>

<Dialog bind:open={linking} title={labels.byLink} closeLabel={labels.close}>
	<!-- Not a form: this part can stand inside one, and forms do not nest. -->
	<div class="flex gap-2">
		<Input
			inputmode="url"
			class="min-w-0 flex-1"
			aria-label={labels.address}
			placeholder="https://"
			bind:value={address}
			onkeydown={(event) => {
				if (event.key !== 'Enter') return;
				event.preventDefault();
				apply();
			}}
		/>
		<Button type="button" variant="primary" disabled={!address.trim()} onclick={apply}>
			{labels.apply}
		</Button>
	</div>
</Dialog>
