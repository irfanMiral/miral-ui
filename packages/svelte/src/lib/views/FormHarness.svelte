<script lang="ts">
	import { setWorkbench, Workbench } from '../kernel/workbench.svelte';
	import { setViewHost } from '../kernel/view-host';
	import { untrack } from 'svelte';
	import FormView from './FormView.svelte';

	interface Props {
		fail?: boolean;
		drafts?: boolean;
		/** Adds content below the fields that has a change of its own. */
		lines?: boolean;
		/** Puts the last fields in a group of their own that starts closed. */
		folds?: boolean;
		/** Puts the group `Rarely` in the narrow column, with a block at its foot. */
		beside?: boolean;
		onsubmit?: (values: Record<string, string>) => void;
		onaction?: () => void;
		/** Adds the second way to send, "Draft", and what it does. */
		draft?: (values: Record<string, string>) => void;
		draftFails?: boolean;
		/** With `beside`, puts the extra content in the wide column. */
		wideLines?: boolean;
		/** With `beside`, a block at the head of the narrow column. */
		head?: boolean;
	}
	const {
		fail = false,
		drafts = false,
		lines = false,
		folds = false,
		beside = false,
		onsubmit,
		onaction,
		draft,
		draftFails = false,
		wideLines = false,
		head = false
	}: Props = $props();

	const workbench = new Workbench('test', () => {}, false);
	setWorkbench(workbench);
	// Only a hosted form hands its buttons to the shell.
	if (untrack(() => lines)) {
		setViewHost({
			tabId: 't1',
			active: true,
			visible: true,
			embedded: false,
			revision: 0
		});
	}
	let line = $state('');
	const dirty = $derived(workbench.tabs.dirty.has('t1'));
</script>

<FormView
	tabId="t1"
	fields={[
		{ name: 'name', label: 'Name', required: true },
		{ name: 'email', label: 'Email', type: 'email' },
		{
			name: 'address',
			label: 'Address',
			check: {
				with: ['name'],
				run: async ({ name, address }) =>
					!address && !name
						? undefined
						: address === 'taken'
							? {
									tone: 'bad',
									text: 'Taken',
									suggestion: { value: 'taken-2', label: 'Use taken-2' }
								}
							: address === 'known'
								? { tone: 'plain', text: 'Seen before' }
								: { tone: 'good', text: `Free: ${address || name}` }
			},
			action: { label: 'New address', run: () => onaction?.() }
		},
		{
			name: 'plan',
			label: 'Plan',
			type: 'select',
			items: [
				{ value: 'basic', label: 'Basic' },
				{ value: 'pro', label: 'Pro' },
				{ value: 'team', label: 'Team' }
			],
			fills: (plan) =>
				({ pro: { address: 'pro.example' }, team: { address: 'team.example' } })[plan]
		},
		{ name: 'news', label: 'Newsletter', type: 'switch' },
		{ name: 'seats', label: 'Seats', when: (values) => values.plan === 'pro' },
		...(folds
			? [
					{ name: 'code', label: 'Code', group: 'Rarely', required: true },
					{ name: 'weight', label: 'Weight', group: 'Rarely' }
				]
			: [])
	]}
	folded={beside ? [] : ['Rarely']}
	side={beside ? ['Rarely'] : []}
	sideExtra={beside ? foot : undefined}
	sideHead={beside && head ? top : undefined}
	extraAfter={folds ? '' : undefined}
	initial={{
		name: '',
		email: '',
		address: '',
		plan: 'basic',
		news: 'false',
		seats: '',
		code: '',
		weight: ''
	}}
	submit={async (values) => {
		if (fail) throw new Error('boom');
		onsubmit?.(values);
	}}
	errorText={() => 'Could not save'}
	cancellable={!lines}
	extraWide={wideLines}
	alternative={draft
		? {
				label: 'Draft',
				submit: async (values) => {
					if (draftFails) throw new Error('no');
					draft(values);
				}
			}
		: undefined}
	extra={lines ? below : undefined}
	extraDirty={line !== ''}
	ondiscard={() => (line = '')}
	labels={{
		save: 'Save',
		saving: 'Saving',
		saved: 'Saved',
		cancel: 'Cancel',
		...(drafts
			? { draft: { found: 'Draft found', restore: 'Restore draft', discard: 'Discard draft' } }
			: {})
	}}
/>
{#snippet top()}
	<p>Head of the side</p>
{/snippet}
{#snippet foot()}
	<p>Foot of the side</p>
{/snippet}
{#snippet below(values: Record<string, string>)}
	<p>plan {values.plan}</p>
	<label>Line <input bind:value={line} /></label>
{/snippet}
<p>dirty {dirty}</p>
<button type="button" onclick={() => workbench.forms.of('t1')?.cancel()}>Bar cancel</button>
