<script lang="ts">
	import ImageIcon from '@lucide/svelte/icons/image';
	import { untrack } from 'svelte';
	import PictureGrid from '../components/PictureGrid.svelte';
	import Button from './Button.svelte';
	import Dialog from './Dialog.svelte';
	import FileManager from './FileManager.svelte';
	import FilePicker from './FilePicker.svelte';
	import Input from './Input.svelte';
	import type { PictureFileSource, PictureOption, PictureSource } from './picture-types';

	interface Props {
		/** The address of the picture, or empty for none. */
		value?: string;
		/** With `folders` the dialog is a file manager. */
		source: PictureSource | PictureFileSource;
		/** The name of the field, said with its buttons. */
		label: string;
		disabled?: boolean;
		/** The dialog, to open from outside. */
		open?: boolean;
		/** Only the dialog: the caller has its own button. */
		bare?: boolean;
		onValueChange?: (value: string) => void;
	}

	let {
		value = $bindable(''),
		source,
		label,
		disabled,
		open = $bindable(false),
		bare = false,
		onValueChange
	}: Props = $props();
	const words = $derived(source.labels);
	const files = $derived('folders' in source ? source : undefined);
	// Only a plain source searches and uploads here; a file manager does both itself.
	const plain = $derived('folders' in source ? undefined : source);
	const accept = $derived(source.accept ?? 'image/*');
	const chooseLabel = $derived(
		'folders' in source ? (source.labels.choose ?? source.labels.pick) : source.labels.choose
	);
	const changeLabel = $derived(
		'folders' in source ? (source.labels.change ?? source.labels.replace) : source.labels.change
	);
	const dialogTitle = $derived(
		'folders' in source ? (source.labels.choose ?? source.labels.files) : source.labels.choose
	);

	let over = $state(false);
	let query = $state('');
	let address = $state('');
	let found = $state.raw<PictureOption[]>();
	let busy = $state(false);
	let problem = $state('');

	$effect(() => {
		if (!open || !plain) return;
		const text = query.trim();
		const stop = new AbortController();
		// The first ones come at once; typing waits until the person pauses.
		const wait = setTimeout(
			() => {
				plain
					.search(text, stop.signal)
					.then((all) => {
						if (!stop.signal.aborted) found = all;
					})
					.catch((error: unknown) => {
						if (stop.signal.aborted) return;
						found = [];
						problem = plain.errorText(error);
					});
			},
			untrack(() => found) ? 250 : 0
		);
		return () => {
			clearTimeout(wait);
			stop.abort();
		};
	});

	function show() {
		found = undefined;
		query = '';
		address = '';
		problem = '';
		open = true;
	}

	function take(next: string) {
		value = next;
		onValueChange?.(next);
		open = false;
	}

	async function upload(file: File) {
		if (busy || !plain) return;
		busy = true;
		problem = '';
		try {
			take(await plain.upload(file));
		} catch (error) {
			problem = plain.errorText(error);
		} finally {
			busy = false;
		}
	}

	const hasFile = (event: DragEvent) =>
		event.dataTransfer?.types.includes('Files') && !disabled && !files;
	const dropping = {
		ondragover: (event: DragEvent) => {
			if (!hasFile(event)) return;
			event.preventDefault();
			over = true;
		},
		ondragleave: () => (over = false),
		ondrop: (event: DragEvent) => {
			if (!hasFile(event)) return;
			event.preventDefault();
			over = false;
			const file = event.dataTransfer?.files[0];
			if (file) void upload(file);
		}
	};
</script>

{#snippet trouble()}
	{#if problem}<p role="alert" class="m-0 text-danger">{problem}</p>{/if}
{/snippet}

<!-- A picture, chosen from those that are there, sent from the device or dropped here. -->
{#if !bare}
	<div role="group" aria-label={label} class="flex min-w-0 flex-col gap-2" {...dropping}>
		<div class="flex min-w-0 items-center gap-3">
			<span
				class={[
					'flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-ui bg-muted text-muted-foreground',
					over && 'outline-2 outline-offset-2 outline-ring'
				]}
			>
				{#if value}
					<img src={value} alt="" class="size-full object-contain" />
				{:else}
					<ImageIcon class="size-5" aria-hidden="true" />
				{/if}
			</span>
			<div class="flex min-w-0 flex-wrap gap-1">
				<Button type="button" data-variant="outline" disabled={disabled || busy} onclick={show}>
					{busy && plain ? plain.labels.uploading : value ? changeLabel : chooseLabel}
				</Button>
				{#if value}
					<Button
						type="button"
						data-variant="ghost"
						disabled={disabled || busy}
						onclick={() => take('')}
					>
						{words.remove}
					</Button>
				{/if}
			</div>
		</div>
		{#if !open}{@render trouble()}{/if}
	</div>
{/if}

<Dialog
	bind:open
	title={dialogTitle}
	closeLabel={words.close}
	class={files ? 'w-[min(72rem,calc(100vw-2rem))]' : 'w-[min(44rem,calc(100vw-2rem))]'}
>
	{#if files}
		<!-- Most of the screen, with the pick button inside the part, so it never scrolls away. -->
		<div class="h-[min(44rem,calc(100dvh-10rem))]">
			<FileManager
				fill
				source={files}
				mode="pick"
				kinds={['image']}
				onpick={(chosen) => take(chosen[0].src)}
			/>
		</div>
	{:else if plain}
		{const w = $derived(plain.labels)}
		<div class="flex flex-col gap-3" role="presentation" {...dropping}>
			<div class="flex gap-2">
				<Input
					type="search"
					class="min-w-0 flex-1"
					aria-label={w.search}
					placeholder={w.search}
					bind:value={query}
				/>
				<FilePicker
					label={busy ? w.uploading : w.upload}
					{accept}
					disabled={busy}
					onpick={(file) => void upload(file)}
				/>
			</div>
			{@render trouble()}
			<div class="h-[min(24rem,45dvh)] overflow-y-auto p-1">
				{#if found?.length}
					<PictureGrid
						label={w.choose}
						items={found.map((one) => ({ id: one.src, src: one.small ?? one.src, alt: one.name }))}
						chosen={value}
						onpick={take}
					/>
				{:else if found}
					<p class="m-0 text-muted-foreground">{w.empty}</p>
				{/if}
			</div>
			<!-- Not a form: this dialog can stand inside one, and forms do not nest. -->
			<div class="flex gap-2">
				<Input
					inputmode="url"
					class="min-w-0 flex-1"
					aria-label={w.address}
					placeholder={w.address}
					bind:value={address}
					onkeydown={(event) => {
						if (event.key !== 'Enter') return;
						event.preventDefault();
						if (address.trim()) take(address.trim());
					}}
				/>
				<Button
					type="button"
					data-variant="outline"
					disabled={!address.trim()}
					onclick={() => take(address.trim())}
				>
					{w.apply}
				</Button>
			</div>
		</div>
	{/if}
</Dialog>
