<!-- The fields that need nothing large: text, a password, a short choice. `EntryView` has no others, so
     a page to sign in does not load a calendar and a text editor. -->
<script lang="ts">
	import { Field, FieldDescription, FieldLabel } from '@ui-sdk/svelte/field';
	import { Input } from '@ui-sdk/svelte/input';
	import type { Snippet } from 'svelte';
	import PasswordInput from '../controls/PasswordInput.svelte';
	import Select from '../controls/Select.svelte';
	import Switch from '../controls/Switch.svelte';
	import type { FormField } from './types';

	interface Props {
		field: FormField;
		value: string;
		/** Another control, with the same label and hint. */
		control?: Snippet;
		/** Shown under the hint. */
		note?: Snippet;
	}
	let { field, value = $bindable(), control, note }: Props = $props();
</script>

<Field name={field.name}>
	<FieldLabel>{field.label}</FieldLabel>
	{#if control}
		{@render control()}
	{:else if field.type === 'select'}
		<Select items={field.items ?? []} bind:value />
	{:else if field.type === 'switch'}
		<div class="miral-switchline">
			<Switch
				bind:checked={() => value === 'true', (on) => (value = String(on))}
				disabled={field.readonly}
			/>
		</div>
	{:else if field.type === 'password' && field.reveal}
		<PasswordInput
			bind:value
			revealLabel={field.reveal}
			autocomplete={field.autocomplete === 'new-password' ? 'new-password' : 'current-password'}
			required={field.required}
			minlength={field.minlength}
		/>
	{:else}
		<Input
			type={field.type === 'picture' || field.type === 'color' ? 'text' : (field.type ?? 'text')}
			bind:value
			required={field.required}
			readonly={field.readonly}
			autocomplete={field.autocomplete}
			minlength={field.minlength}
			inputmode={field.inputmode}
		/>
	{/if}
	{#if field.hint || note}
		<div class="miral-fieldnote">
			{#if field.hint}<FieldDescription>{field.hint}</FieldDescription>{/if}
			{@render note?.()}
		</div>
	{/if}
</Field>
