<!-- The box an answer is written in. It empties itself once the answer is sent, and an answer that is
     not sent yet counts as unsaved work of the tab. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import Button from '../controls/Button.svelte';
	import Textarea from '../controls/Textarea.svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench } from '../kernel/workbench.svelte';

	interface Props {
		/** Names the box, and stands in it while it is empty. */
		label: string;
		send: string;
		/** Who will see the answer, or what sending does. */
		hint?: string;
		/** The answer to change, when it was sent before. */
		value?: string;
		/** The words so far, when they are kept outside, so that two places can show the same draft. A draft
		 *  that is kept is not unsaved work of the tab. */
		draft?: string;
		maxlength?: number;
		onsend: (text: string) => Promise<void>;
		/** Another way to send the same words, like a note only our own people see. */
		aside?: { label: string; onsend: (text: string) => Promise<void> };
		/** Turns whatever `onsend` threw into words for the person. */
		errorText: (error: unknown) => string;
		/** Shown with `oncancel`: gives up the change of an earlier answer. */
		cancel?: string;
		oncancel?: () => void;
	}
	let {
		label,
		send,
		hint,
		value = '',
		draft = $bindable(),
		maxlength,
		onsend,
		aside,
		errorText,
		cancel,
		oncancel
	}: Props = $props();

	let own = $state(untrack(() => value));
	const shared = $derived(draft !== undefined);
	const text = $derived(draft ?? own);
	const write = (next: string) => {
		if (shared) draft = next;
		else own = next;
	};
	let sending = $state(false);
	let failure = $state('');
	const changed = $derived(text.trim() !== value.trim());

	const workbench = getWorkbench();
	const tabId = getViewHost()?.tabId;
	$effect(() => {
		if (!tabId || !changed || shared) return;
		workbench.tabs.dirty.add(tabId);
		return () => workbench.tabs.dirty.delete(tabId);
	});

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		void put(onsend);
	}
	async function put(send: (text: string) => Promise<void>) {
		if (sending || !changed) return;
		sending = true;
		failure = '';
		try {
			await send(text.trim());
			write(value);
		} catch (error) {
			failure = errorText(error);
		} finally {
			sending = false;
		}
	}
</script>

<form method="POST" {onsubmit} class="flex flex-col gap-2">
	{#if failure}
		<p role="alert" class="rounded-ui bg-danger/10 px-3 py-2 text-danger">{failure}</p>
	{/if}
	<Textarea
		bind:value={() => text, write}
		rows={3}
		{maxlength}
		class="w-full"
		aria-label={label}
		placeholder={label}
		onkeydown={(event: KeyboardEvent) => {
			if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
			event.preventDefault();
			(event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}}
	/>
	<div class="flex items-center gap-2">
		{#if hint}<p class="text-xs text-muted-foreground">{hint}</p>{/if}
		<div class="ms-auto flex shrink-0 gap-2">
			{#if cancel && oncancel}
				<Button type="button" data-variant="ghost" onclick={oncancel}>{cancel}</Button>
			{/if}
			{#if aside}
				<Button
					type="button"
					data-variant="ghost"
					disabled={sending || !changed}
					onclick={() => void put(aside.onsend)}
				>
					{aside.label}
				</Button>
			{/if}
			<Button type="submit" data-variant="solid" disabled={sending || !changed}>{send}</Button>
		</div>
	</div>
</form>
