<script lang="ts">
	import { Badge, DefList, FormView, RecordView, toast, type ViewProps } from '../lib';
	import { RichText } from '../lib/editor';
	import { businesses } from './people';

	const { params, tabId }: ViewProps = $props();
	const shown = $derived(businesses.find((b) => b.id === params.id));
</script>

{#snippet badge()}{#if shown}<Badge tone="success">{shown.status}</Badge>{/if}{/snippet}

{#snippet details()}
	<FormView
		{tabId}
		editor={RichText}
		errorText={() => 'Could not save'}
		initial={{
			name: shown?.name ?? '',
			email: '',
			city: shown?.city ?? 'Lisbon',
			plan: shown?.plan ?? 'Pro',
			start: '',
			note: ''
		}}
		fields={[
			{ name: 'name', label: 'Business name', required: true, group: 'General' },
			{ name: 'email', label: 'Email', type: 'email', group: 'General' },
			{ name: 'city', label: 'City', group: 'General' },
			{
				name: 'plan',
				label: 'Plan',
				type: 'select',
				group: 'Subscription',
				items: [
					{ value: 'Basic', label: 'Basic' },
					{ value: 'Pro', label: 'Pro' }
				],
				fills: (plan) => (plan === 'Pro' ? { note: 'Priority support' } : undefined)
			},
			{ name: 'start', label: 'Start date', type: 'date', group: 'Subscription' },
			{ name: 'note', label: 'Note', type: 'richtext', wide: true, group: 'Note' }
		]}
		folded={['Note']}
		side={['Subscription']}
		sideExtra={planNote}
		sideHead={planHead}
		submit={async () => void toast('Saved')}
		alternative={{ label: 'Save as draft', submit: async () => void toast('Kept as draft') }}
		labels={{
			save: 'Save',
			saving: 'Saving',
			saved: 'Saved',
			cancel: 'Cancel',
			unsaved: 'Unsaved changes',
			richText: {
				bold: 'Bold',
				italic: 'Italic',
				heading: 'Heading',
				bullets: 'Bullets',
				numbers: 'Numbers',
				link: 'Link',
				address: 'Link address',
				apply: 'Apply',
				unlink: 'Remove link'
			}
		}}
	/>
{/snippet}
{#snippet planHead()}
	<p class="m-0 text-muted-foreground">This is the account of one customer.</p>
{/snippet}
{#snippet planNote()}
	<p class="m-0 text-muted-foreground">Changes of the plan apply from the next month.</p>
{/snippet}
{#snippet usage()}
	<div class="miral-card">
		<DefList
			layout="rows"
			items={[
				{ label: 'Outlets', value: '2 / 5' },
				{ label: 'Products', value: '184 / 1000' },
				{ label: 'Team members', value: '6 / 10' }
			]}
		/>
	</div>
{/snippet}

<RecordView
	title={shown?.name ?? 'New business'}
	{badge}
	facts={shown
		? [
				{ label: 'Plan', value: shown.plan },
				{ label: 'Monthly', value: shown.monthly }
			]
		: []}
	tabs={[
		{ id: 'details', label: 'Details', content: details },
		{ id: 'usage', label: 'Usage', content: usage, disabled: !shown }
	]}
	tabsLabel="Business"
	actionsLabel="Actions"
	cancelLabel="Keep it"
	actions={shown
		? [
				{
					id: 'renew',
					label: 'Renew',
					primary: true,
					run: () => void toast('Renewed')
				},
				{
					id: 'suspend',
					label: 'Suspend',
					danger: true,
					confirm: 'The business can no longer sign in.',
					run: () => void toast('Suspended')
				}
			]
		: []}
/>
