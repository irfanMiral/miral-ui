<script lang="ts">
	import { CreditCardIcon, StoreIcon } from '@lucide/svelte';
	import { HubView, type HubArea } from '../lib';

	const areas: HubArea[] = [
		{
			id: 'business',
			label: 'Business',
			hint: 'Who you are and where you work',
			icon: StoreIcon,
			parts: [
				{ href: '/company', label: 'Company', words: ['Legal name', 'Tax number'] },
				{ href: '/places', label: 'Places', words: ['Opening hours'] }
			]
		},
		{
			id: 'money',
			label: 'Payments',
			hint: 'How customers pay you',
			icon: CreditCardIcon,
			parts: [{ href: '/controls', label: 'Payment methods', words: ['Bank account'] }]
		}
	];
</script>

<HubView title="Settings" {areas} searchLabel="Search the settings" empty="Nothing found." />
