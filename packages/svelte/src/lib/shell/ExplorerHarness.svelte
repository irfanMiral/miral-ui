<script lang="ts">
	import { BoxIcon } from '@lucide/svelte';
	import Explorer from './Explorer.svelte';
	import type { ShellModule } from './types';

	const { area = 'sales', current = '/orders' }: { area?: string; current?: string } = $props();
	let loads = $state(0);
	const modules: ShellModule[] = [
		{
			id: 'sales',
			label: 'Sales',
			icon: BoxIcon,
			items: [
				{ id: 'orders', href: '/orders', label: 'Orders', icon: BoxIcon },
				{ id: 'quotes', href: '/quotes', label: 'Quotes', icon: BoxIcon, section: 'More' },
				{
					id: 'products',
					href: '/products',
					label: 'Products',
					icon: BoxIcon,
					load: async () => {
						loads++;
						return [{ id: 'games', href: '/products?category=games', label: 'Games' }];
					}
				}
			]
		},
		{
			id: 'stock',
			label: 'Stock',
			icon: BoxIcon,
			items: [
				{ id: 'moves', href: '/moves', label: 'Movements', icon: BoxIcon, words: ['hareket'] }
			]
		}
	];
</script>

<div style="display: flex; flex-direction: column; height: 600px">
	<Explorer
		id="explorer-test"
		{modules}
		{area}
		{current}
		label="Pages"
		resize="Resize"
		collapseAll="Collapse all"
		filter={{ label: 'Find a page', empty: 'Nothing found' }}
		onopen={() => {}}
	/>
</div>
<p>loads {loads}</p>
