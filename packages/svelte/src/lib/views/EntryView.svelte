<!--
	@component
	One short thing to fill in: signing in, a new password, confirming an address. The button never
	waits for a change, and nothing typed is kept as a draft. Its page is an `EntryFrame`; in a dialog
	it is `bare`.
-->
<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	import { onMount, tick, type Snippet } from 'svelte';
	import Message from '../components/Message.svelte';
	import Spinner from '../components/Spinner.svelte';
	import type { Values } from './form-values';
	import PlainField from './PlainField.svelte';
	import type { FormField } from './types';

	interface Props {
		title?: string;
		/** What this is for, above the fields. */
		text?: string;
		/** Text, email, password and select. */
		fields?: FormField[];
		values?: Values;
		/** Does it. Throw to show an error and keep what was typed. */
		submit: (values: Values) => Promise<unknown>;
		errorText: (error: unknown) => string;
		submitLabel: string;
		/** Said in place of the form once there is nothing left to do. */
		done?: string;
		/** Other ways on, such as "Forgot your password?". */
		links?: { href: string; label: string }[];
		/** No card and no title of its own, for a dialog that has them. */
		bare?: boolean;
		/** Shown under the message once it is done. */
		after?: Snippet;
	}

	let {
		title,
		text,
		fields = [],
		values = $bindable({}),
		submit,
		errorText,
		submitLabel,
		done,
		links = [],
		bare = false,
		after
	}: Props = $props();

	let formEl: HTMLFormElement | undefined = $state();
	let busy = $state(false);
	let failure = $state('');
	// Before the scripts run the browser itself would send the form.
	let ready = $state(false);
	onMount(() => (ready = true));

	const shown = $derived(fields.filter((field) => !field.when || field.when(values)));

	// Ready to type when it opens or asks for one thing more. Not on a phone, where the keyboard would
	// cover the page.
	$effect(() => {
		void shown.length;
		if (!matchMedia('(pointer: fine)').matches) return;
		void tick().then(() =>
			[...(formEl?.querySelectorAll('input') ?? [])].find((input) => !input.value)?.focus()
		);
	});

	async function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		failure = '';
		try {
			await submit({ ...values });
		} catch (error) {
			failure = errorText(error);
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex w-full flex-col gap-4">
	<section class={['flex flex-col gap-4', !bare && 'miral-card']}>
		{#if title}<h1 class="text-(length:--miral-text-lg) font-semibold">{title}</h1>{/if}
		{#if done}
			<Message tone="success" text={done} />
			{@render after?.()}
		{:else}
			{#if text}<p class="text-muted-foreground">{text}</p>{/if}
			<Message text={failure} />
			<!-- POST, so that no browser ever puts a password into an address. -->
			<form bind:this={formEl} method="POST" {onsubmit} class="flex flex-col gap-3">
				{#each shown as field (field.name)}
					<PlainField {field} bind:value={values[field.name]} />
				{/each}
				<!-- Not disabled while it works: that would throw the keyboard off the page. -->
				<Button type="submit" data-variant="solid" disabled={!ready} aria-busy={busy}>
					{#if busy}<Spinner />{/if}
					{submitLabel}
				</Button>
			</form>
		{/if}
	</section>
	{#if links.length}
		<nav class="flex flex-wrap justify-center gap-x-6 gap-y-2" aria-label={title}>
			{#each links as link (link.href)}<a href={link.href}>{link.label}</a>{/each}
		</nav>
	{/if}
</div>
