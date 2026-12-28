<script lang="ts">
	import {
		Avatar,
		Button,
		ConfirmDialog,
		Drawer,
		Menu,
		PageView,
		Pagination,
		Popover,
		Section,
		Tabs,
		Tooltip,
		toast
	} from '../lib';

	const tabs = [
		{ value: 'overview', label: 'Overview' },
		{ value: 'items', label: 'Items' },
		{ value: 'history', label: 'History' }
	];
	const commands = [
		{ value: 'rename', label: 'Rename' },
		{ value: 'copy', label: 'Duplicate' },
		{ value: 'delete', label: 'Delete', disabled: true }
	];

	let tab = $state('overview');
	let last = $state('none');
	let pageNumber = $state(4);
	let drawerOpen = $state(false);
	let confirmOpen = $state(false);
	let removed = $state(0);
</script>

<PageView title="Overlays and navigation">
	<Section title="Tooltip, menu, popover and toast">
		<div class="flex flex-wrap items-center gap-3">
			<Tooltip text="Saves the draft"><Button>Hover or focus me</Button></Tooltip>
			<Menu items={commands} onAction={(value) => (last = value)}>Actions</Menu>
			<Popover title="Share" description="Anyone with the link can view.">
				{#snippet trigger()}Share{/snippet}
				<Button variant="primary">Copy link</Button>
			</Popover>
			<Button onclick={() => toast('Saved')}>Show a toast</Button>
			<span class="text-muted-foreground">Last action: {last}</span>
		</div>
	</Section>
	<Section title="Drawer and confirmation">
		<div class="flex flex-wrap items-center gap-3">
			<Button onclick={() => (drawerOpen = true)}>Open drawer</Button>
			<Button variant="danger" onclick={() => (confirmOpen = true)}>Delete…</Button>
			<span class="text-muted-foreground">Confirmed: {removed}</span>
		</div>
		<Drawer bind:open={drawerOpen} title="Filters" description="Narrow the list.">
			Drag it toward its edge, press Escape or press outside to close.
		</Drawer>
		<ConfirmDialog
			bind:open={confirmOpen}
			title="Delete booking?"
			description="This cannot be undone."
			confirmLabel="Delete"
			danger
			onconfirm={() => removed++}
		/>
	</Section>
	<Section title="Tabs">
		<Tabs bind:value={tab} {tabs} aria-label="Order sections">
			{#snippet panel(t)}<p class="py-3">Content of {t.label}.</p>{/snippet}
		</Tabs>
	</Section>
	<Section title="Pagination and avatar">
		<div class="flex flex-wrap items-center gap-4">
			<Pagination bind:page={pageNumber} pageCount={12} aria-label="Result pages" />
			<Avatar name="Kemal Kaya" />
			<Avatar name="Atlas Tools" />
		</div>
	</Section>
</PageView>
