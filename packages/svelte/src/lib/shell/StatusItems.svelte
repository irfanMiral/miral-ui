<script lang="ts">
	import { BellIcon, FilesIcon, TriangleAlertIcon } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { Workbench } from '../kernel/workbench.svelte';
	import StatusBar from './StatusBar.svelte';
	import type { ShellLabels } from './types';

	interface Props {
		workbench: Workbench;
		labels: ShellLabels;
		userName: string;
		/** The live connection: a dot and its word. */
		live?: () => { state: 'live' | 'connecting' | 'paused'; label: string };
		/** The app's own entries, before the shell's. */
		children?: Snippet;
	}
	const { workbench, labels, userName, live, children }: Props = $props();

	const sick = $derived(
		workbench.supervisor.health === 'ok'
			? []
			: workbench.supervisor.report().filter((module) => module.health !== 'ok')
	);
	// The count of the Problems panel, when the app brings one that counts.
	const problems = $derived(workbench.panels.get('problems')?.count?.() ?? 0);
	const problemsTitle = $derived(workbench.panels.get('problems')?.title ?? '');
	const button =
		'flex items-center gap-1 border-0 bg-transparent p-0 text-inherit hover:text-foreground';
</script>

<StatusBar label={labels.status}>
	{#snippet start()}
		<span class="flex items-center font-medium text-foreground">{labels.appName}</span>
		<button
			type="button"
			class={button}
			title={labels.openTabs}
			aria-label={`${labels.openTabs}: ${workbench.tabs.tabs.length}`}
			onclick={() => workbench.host.palette('pages')}
		>
			<FilesIcon class="size-3" aria-hidden="true" />
			<span>{workbench.tabs.tabs.length}</span>
		</button>
	{/snippet}
	{#snippet end()}
		{#if live}
			{@const now = live()}
			<span class="flex items-center gap-1" role="status" data-live={now.state}>
				<span
					class={[
						'size-1.5 rounded-full',
						now.state === 'live'
							? 'bg-success'
							: now.state === 'connecting'
								? 'bg-warning'
								: 'bg-muted-foreground'
					]}
					aria-hidden="true"
				></span>
				<span>{now.label}</span>
			</span>
		{/if}
		{@render children?.()}
		{#if sick.length}
			<span
				class={[
					'flex items-center gap-1',
					workbench.supervisor.health === 'failed' ? 'text-danger' : 'text-warning'
				]}
				role="status"
				title={`${labels.moduleHealth}: ${sick.map((s) => `${s.id} (${s.errors})`).join(', ')}`}
			>
				<TriangleAlertIcon class="size-3" aria-hidden="true" />
				<span>{sick.length}</span>
			</span>
		{/if}
		{#if problems > 0}
			<button
				type="button"
				class={[button, 'text-warning']}
				aria-label={`${problemsTitle}: ${problems}`}
				title={problemsTitle}
				onclick={() => workbench.panel.show('problems')}
			>
				<TriangleAlertIcon class="size-3" aria-hidden="true" />
				<span>{problems}</span>
			</button>
		{/if}
		<button
			type="button"
			class={button}
			aria-label={workbench.panel.unread > 0
				? `${labels.notifications}: ${workbench.panel.unread}`
				: labels.notifications}
			title={labels.notifications}
			onclick={() => workbench.panel.show('notifications')}
		>
			<BellIcon class="size-3" aria-hidden="true" />
			{#if workbench.panel.unread > 0}<span>{workbench.panel.unread}</span>{/if}
		</button>
		<span>{userName}</span>
	{/snippet}
</StatusBar>
