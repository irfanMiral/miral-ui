<script lang="ts">
	import {
		BoldIcon,
		CheckIcon,
		HeadingIcon,
		ItalicIcon,
		LinkIcon,
		ListIcon,
		ListOrderedIcon,
		UnlinkIcon
	} from '@lucide/svelte';
	import { Input } from '@ui-sdk/svelte/input';
	import { tick, untrack } from 'svelte';
	import IconButton from '../components/IconButton.svelte';
	import type { RichEditor, Tool } from './rich-editor';
	import type { RichTextLabels } from './rich-text-types';

	interface Props {
		/** Markdown. */
		value: string;
		/** Names the box for screen readers; the toolbar's buttons are named by `tools`. */
		label: string;
		tools: RichTextLabels;
	}

	let { value = $bindable(''), label, tools }: Props = $props();

	let host: HTMLDivElement | undefined = $state();
	let editor = $state.raw<RichEditor>();
	let active = $state.raw<Tool[]>([]);
	let linking = $state(false);
	let address = $state('');
	let refused = $state(false);
	let addressRow: HTMLDivElement | undefined = $state();

	$effect(() => {
		const el = host;
		if (!el) return;
		let made: RichEditor | undefined;
		let gone = false;
		void import('./rich-editor').then(({ createRichEditor }) => {
			if (gone) return;
			made = createRichEditor(el, {
				label: untrack(() => label),
				value: untrack(() => value ?? ''),
				onchange: (next) => (value = next),
				onactive: (next) => (active = next),
				onlink: () => void openLink()
			});
			editor = made;
		});
		return () => {
			gone = true;
			made?.destroy();
			editor = undefined;
		};
	});
	$effect(() => editor?.show(value ?? ''));

	async function openLink() {
		address = editor?.address() ?? '';
		refused = false;
		linking = true;
		await tick();
		addressRow?.querySelector('input')?.focus();
	}
	function closeLink() {
		linking = false;
		editor?.focus();
	}
	function setLink(to: string) {
		if (editor?.link(to)) linking = false;
		else refused = true;
	}
	function addressKeys(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		if (event.key === 'Enter') setLink(address);
		else closeLink();
	}
	/** A button that took the focus would also take the selection out of the text. */
	const keepSelection = (event: MouseEvent) => event.preventDefault();
</script>

{#snippet tool(id: Exclude<Tool, 'link'>, icon: typeof BoldIcon, name: string, shortcut?: string)}
	<IconButton
		{icon}
		label={name}
		{shortcut}
		pressed={active.includes(id)}
		onmousedown={keepSelection}
		onclick={() => editor?.run(id)}
	/>
{/snippet}

<div class="miral-richtext">
	<div role="toolbar" aria-label={label} class="miral-richtext-bar">
		{@render tool('bold', BoldIcon, tools.bold, 'Ctrl+B')}
		{@render tool('italic', ItalicIcon, tools.italic, 'Ctrl+I')}
		{@render tool('heading', HeadingIcon, tools.heading)}
		<span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>
		{@render tool('bullets', ListIcon, tools.bullets)}
		{@render tool('numbers', ListOrderedIcon, tools.numbers)}
		<IconButton
			icon={LinkIcon}
			label={tools.link}
			shortcut="Ctrl+K"
			pressed={active.includes('link')}
			onmousedown={keepSelection}
			onclick={() => (linking ? closeLink() : void openLink())}
		/>
	</div>
	{#if linking}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div bind:this={addressRow} class="miral-richtext-bar" onkeydown={addressKeys}>
			<Input
				bind:value={address}
				aria-label={tools.address}
				placeholder="https://"
				aria-invalid={refused || undefined}
				class="min-w-0 flex-1"
			/>
			<IconButton icon={CheckIcon} label={tools.apply} onclick={() => setLink(address)} />
			{#if active.includes('link')}
				<IconButton icon={UnlinkIcon} label={tools.unlink} onclick={() => setLink('')} />
			{/if}
		</div>
	{/if}
	<div bind:this={host} class="miral-richtext-body" aria-busy={!editor}></div>
</div>
