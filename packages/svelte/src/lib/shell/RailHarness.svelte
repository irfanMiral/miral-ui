<script lang="ts">
	import { BoxIcon } from '@lucide/svelte';
	import { setShell, ShellState } from '../kernel/shell-state.svelte';
	import Rail from './Rail.svelte';

	const { active, onselect }: { active?: string; onselect: (id: string) => void } = $props();
	setShell(new ShellState());
	const items = [
		'Home',
		'Sales',
		'Products',
		'Stock',
		'Customers',
		'Finance',
		'Reports',
		'Settings'
	].map((label) => ({ id: label.toLowerCase(), label, icon: BoxIcon }));
</script>

<Rail {items} {active} {onselect} label="Modules" more="More" />
