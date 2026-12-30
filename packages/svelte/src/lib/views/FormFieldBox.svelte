<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	import { Textarea } from '@ui-sdk/svelte/textarea';
	import Checkbox from '../controls/Checkbox.svelte';
	import ColorInput from '../controls/ColorInput.svelte';
	import Lookup from '../controls/Lookup.svelte';
	import MultiSelect from '../controls/MultiSelect.svelte';
	import type { LookupSource } from '../controls/lookup-types';
	import PictureInput from '../controls/PictureInput.svelte';
	import type { RichTextEditor } from '../controls/rich-text-types';
	import DatePicker from '../controls/DatePicker.svelte';
	import type { CalendarLabels } from '../controls/date-types';
	import FieldCheck from './FieldCheck.svelte';
	import PlainField from './PlainField.svelte';
	import type { FormField, FormLabels } from './types';

	interface Props {
		field: FormField;
		/** `checkboxes` keeps the ticked ones as a list with commas. */
		value: string;
		/** The whole form, for a field whose check looks at others too. */
		values: Record<string, string>;
		source?: LookupSource;
		richText: FormLabels['richText'];
		editor?: RichTextEditor;
		calendar?: CalendarLabels;
		/** Somebody else saved this field while the person had typed in it. */
		elsewhere?: {
			text: string;
			keep: string;
			take: string;
			onkeep: () => void;
			ontake: () => void;
		};
	}
	let {
		field,
		value = $bindable(),
		values,
		source,
		richText,
		editor: Editor,
		calendar,
		elsewhere
	}: Props = $props();

	/** More boxes than this are a wall: a list that opens takes their place. */
	const MANY = 15;
	const picker = $derived(field.type === 'checkboxes' && (field.items?.length ?? 0) > MANY);
	const large = $derived(
		picker ||
			(field.type === 'lookup' && !!source) ||
			(field.type === 'picture' && !!field.pictures) ||
			field.type === 'color' ||
			(field.type === 'date' && !!calendar) ||
			field.type === 'textarea' ||
			field.type === 'richtext'
	);
	/** Long texts and boxes to tick take the whole line; a long word like an address takes two places. */
	const block = $derived(
		field.type === 'textarea' || field.type === 'richtext' || field.type === 'checkboxes'
	);
	const ticked = $derived((value ?? '').split(',').filter(Boolean));
</script>

{#snippet control()}
	{#if field.type === 'lookup' && source}
		<Lookup {source} bind:value placeholder={field.placeholder} required={field.required} />
	{:else if picker}
		<MultiSelect
			groups={[{ label: '', items: field.items ?? [] }]}
			value={ticked}
			placeholder={field.placeholder}
			aria-label={field.label}
			onValueChange={(picked) => (value = picked.join(','))}
		/>
	{:else if field.type === 'picture' && field.pictures}
		<PictureInput bind:value source={field.pictures} label={field.label} />
	{:else if field.type === 'date' && calendar}
		<DatePicker bind:value labels={calendar} required={field.required} aria-label={field.label} />
	{:else if field.type === 'color'}
		<ColorInput bind:value pickLabel={field.label} placeholder={field.placeholder} />
	{:else if field.type === 'richtext' && richText && Editor}
		<Editor bind:value label={field.label} tools={richText} />
	{:else}
		<Textarea bind:value required={field.required} rows={4} />
	{/if}
{/snippet}

{#snippet note()}
	{#if elsewhere}
		<p role="status" class="m-0 flex flex-wrap items-center gap-x-2 text-muted-foreground">
			<span>{elsewhere.text}</span>
			<Button type="button" data-variant="ghost" onclick={elsewhere.onkeep}>
				{elsewhere.keep}
			</Button>
			<Button type="button" data-variant="ghost" onclick={elsewhere.ontake}>
				{elsewhere.take}
			</Button>
		</p>
	{/if}
	{#if field.check}
		<FieldCheck name={field.name} check={field.check} {values} ontake={(next) => (value = next)} />
	{/if}
	{#if field.action}
		<div class="-ms-3">
			<Button type="button" data-variant="ghost" onclick={field.action.run}>
				{field.action.label}
			</Button>
		</div>
	{/if}
{/snippet}

<div
	class="miral-fieldbox"
	data-wide={field.wide ? (block ? 'full' : 'line') : undefined}
	data-switch={field.type === 'switch' || undefined}
>
	{#if field.type === 'checkboxes' && !picker}
		<fieldset class="miral-fieldboxes m-0 min-w-0 border-0 p-0">
			<legend class="mb-1">{field.label}</legend>
			<div class="grid [grid-template-columns:repeat(auto-fill,minmax(11rem,1fr))] gap-x-4 gap-y-1">
				{#each field.items ?? [] as item (item.value)}
					<Checkbox
						label={item.label}
						checked={ticked.includes(item.value)}
						onCheckedChange={(on) => {
							const next = on
								? [...ticked, item.value]
								: ticked.filter((one) => one !== item.value);
							value = next.join(',');
						}}
					/>
				{/each}
			</div>
			{#if field.hint}<p class="mt-1 text-muted-foreground">{field.hint}</p>{/if}
		</fieldset>
	{:else}
		<PlainField {field} bind:value control={large ? control : undefined} {note} />
	{/if}
</div>
