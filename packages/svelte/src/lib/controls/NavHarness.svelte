<!-- Test helper: the snippet-based wrappers, wired as an app would use them. -->
<script lang="ts">
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import Button from './Button.svelte';
	import Menu from './Menu.svelte';
	import Popover from './Popover.svelte';
	import Tabs from './Tabs.svelte';
	import Tooltip from './Tooltip.svelte';

	let last = $state('none');
	let tab = $state('one');
</script>

<Tabs
	bind:value={tab}
	aria-label="Sections"
	tabs={[
		{ value: 'one', label: 'One' },
		{ value: 'two', label: 'Two' },
		{ value: 'three', label: 'Three', disabled: true }
	]}
>
	{#snippet panel(t)}<p>Panel {t.label}</p>{/snippet}
</Tabs>
<p>tab {tab}</p>

<Menu
	items={[
		{ value: 'rename', label: 'Rename' },
		{ value: 'copy', label: 'Duplicate' }
	]}
	onAction={(value) => (last = value)}
>
	Actions
</Menu>
<Menu
	icon={EllipsisIcon}
	aria-label="More"
	items={[{ value: 'archive', label: 'Archive' }]}
	onAction={(value) => (last = value)}
/>
<p>last {last}</p>

<Tooltip text="Saves the draft"><Button>Save</Button></Tooltip>

<Popover title="Share" description="Anyone with the link can view.">
	{#snippet trigger()}Share{/snippet}
	<Button>Copy link</Button>
</Popover>
