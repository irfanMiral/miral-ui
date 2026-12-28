<script lang="ts">
	import Button from './Button.svelte';

	interface Props {
		/** What the button says, like "Choose a file". */
		label: string;
		/** Accepted types, as in the `accept` attribute. */
		accept?: string;
		disabled?: boolean;
		/** Shows the name of the chosen file, for a form that is sent later. */
		showName?: boolean;
		/** Several files at once; `onpick` is then called for each. */
		multiple?: boolean;
		/** `primary` when choosing a file is the main action of the view. */
		variant?: 'primary' | 'secondary';
		onpick: (file: File) => void;
	}

	const {
		label,
		accept,
		disabled,
		showName = false,
		multiple = false,
		variant = 'secondary',
		onpick
	}: Props = $props();

	let input: HTMLInputElement | undefined = $state();
	let name = $state('');
</script>

<div class="flex min-w-0 items-center gap-2">
	<!-- The browser's own file field cannot be styled, so the button opens it. -->
	<input
		bind:this={input}
		type="file"
		hidden
		{accept}
		{multiple}
		{disabled}
		onchange={(event) => {
			const files = [...(event.currentTarget.files ?? [])];
			// Emptied, so choosing the same file again counts as a choice.
			event.currentTarget.value = '';
			if (files.length === 0) return;
			name = files[0].name;
			for (const file of files) onpick(file);
		}}
	/>
	<Button type="button" {variant} {disabled} onclick={() => input?.click()}>
		{label}
	</Button>
	{#if showName && name}<span class="truncate text-muted-foreground">{name}</span>{/if}
</div>
