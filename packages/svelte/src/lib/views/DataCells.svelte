<script lang="ts" generics="T extends { id: string }">
	import type { LookupOption } from '../controls/lookup-types';
	import type { CellEditing } from './cell-editing.svelte';
	import type { CellStep } from './cell-steps';
	import CellEdit from './CellEdit.svelte';
	import CellPick from './CellPick.svelte';
	import CellYes from './CellYes.svelte';
	import type { Column } from './types';

	interface Props {
		row: T;
		columns: Column<T>[];
		/** Missing where nothing can be changed. */
		editing?: CellEditing<T>;
		/** Takes a new text, or nothing for a cell that was given up, and goes on from there. */
		done: (
			row: T,
			column: Column<T>,
			text?: string,
			step?: CellStep,
			option?: LookupOption
		) => boolean;
		hint?: string;
		/** The start of the ids of the header cells. */
		heads: string;
	}
	const { row, columns, editing, done, hint, heads }: Props = $props();

	/** The column of this row that is in use. */
	const at = $derived(editing?.at?.row === row.id ? editing.at : undefined);
</script>

{#each columns as col (col.id)}
	{const how = $derived(editing && col.edit)}
	{const value = $derived(how?.value(row))}
	{#if !editing || !how || value === undefined}
		<div role="gridcell" data-align={col.align} data-label={col.header}>
			{@render col.cell(row)}
		</div>
	{:else}
		{const active = $derived(at?.column === col.id)}
		{const open = $derived(editing.isOpen(col))}
		{const leaves = $derived((step: CellStep) => open && step === 'next' && !editing.after(step))}
		<div
			role="gridcell"
			data-align={col.align}
			data-label={col.header}
			data-edit={col.id}
			data-kind={how.kind}
			data-field={(open && how.kind !== 'yes') || undefined}
			data-editing={(active && how.kind !== 'yes') || undefined}
			title={active || open || how.kind === 'yes' ? undefined : hint}
		>
			{#if how.kind === 'yes'}
				<CellYes
					checked={value !== ''}
					label={col.header}
					{active}
					{leaves}
					onchange={(on) => done(row, col, on ? '1' : '')}
					onfocus={() => !active && editing.start(row, col.id)}
					done={(step) => done(row, col, undefined, step)}
				/>
			{:else if active && (how.kind === 'choice' || how.kind === 'date' || how.kind === 'lookup')}
				<CellPick
					{row}
					{how}
					{value}
					label={col.header}
					pressed={at?.pressed}
					{leaves}
					done={(text, step, option) => done(row, col, text, step, option)}
				/>
			{:else if active}
				<CellEdit
					{value}
					label={col.header}
					numeric={how.kind === 'number'}
					proposed={how.proposed?.(row)}
					{leaves}
					done={(text, step) => done(row, col, text, step)}
				/>
			{:else if open}
				<!-- The real control takes its place once it is used, so hundreds of rows stay light. -->
				<button
					type="button"
					tabindex="-1"
					class="miral-cell-rest"
					id="{heads}{col.id}-{row.id}"
					aria-labelledby="{heads}{col.id} {heads}{col.id}-{row.id}"
				>
					{#if value === ''}
						<span data-placeholder>{how.placeholder ?? ''}</span>
					{:else}
						{@render col.cell(row)}
					{/if}
				</button>
			{:else}
				{@render col.cell(row)}
			{/if}
		</div>
	{/if}
{/each}
