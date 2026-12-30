<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { Button } from '@ui-sdk/svelte/button';
	import { getShell } from '../kernel/shell-state.svelte';
	import { MIN_RATIO, type Group, type Orientation } from '../kernel/tabs';
	import type { ResolvedView } from '../kernel/views';
	import type { Workbench } from '../kernel/workbench.svelte';
	import ViewHost from '../kernel/ViewHost.svelte';

	import EditorEmpty from './EditorEmpty.svelte';
	import ViewSlot from '../kernel/ViewSlot.svelte';

	interface Props {
		workbench: Workbench;
		/** The tab strip of one editor group. */
		strip: Snippet<[Group]>;
		/** Shown for the active tab when no registered view matches its address. */
		fallback?: Snippet;
		/** Said when a view's code cannot be loaded, e.g. after losing the network. */
		loadError: string;
		/** Said inside a pane whose page threw while drawing, and the button that draws it again. */
		crashLabels: { message: string; retry: string };
		/** Said on the target a tab is dragged over. */
		dropLabel: string;
		/** Names the divider between two groups. */
		resizeLabel: string;
		/** How many hidden tabs stay mounted. Older ones are released and rebuilt when shown again. */
		maxAlive?: number;
	}

	const {
		workbench,
		strip,
		fallback,
		loadError,
		crashLabels,
		dropLabel,
		resizeLabel,
		maxAlive = 8
	}: Props = $props();
	const tabs = $derived(workbench.tabs);
	const shell = getShell();

	// A phone has no room for two groups: it shows the focused tab only.
	const split = $derived(tabs.split && !shell?.mobile);
	const shown = $derived<string[]>(
		split ? [tabs.shownIn(0)?.id ?? '', tabs.shownIn(1)?.id ?? ''] : [tabs.active?.id ?? '']
	);
	const activeId = $derived(tabs.active?.id);

	// Tabs you visited recently stay mounted, hidden, so they keep their scroll, inputs and loaded
	// data like an editor in a desktop app. The least recently used ones are released. A tab that
	// moves to the other group stays the same element, so it is not rebuilt.
	let recent = $state<string[]>([]);
	$effect(() => {
		const open = new Set(tabs.tabs.map((tab) => tab.id));
		for (const known of pages.keys()) if (!open.has(known)) pages.delete(known);
		const id = activeId;
		// Reading `recent` here must not make the effect depend on what it writes.
		const before = untrack(() => recent);
		recent = [
			...(id ? [id] : []),
			...before.filter((other) => other !== id && open.has(other))
		].slice(0, maxAlive);
	});
	const alive = $derived(
		tabs.tabs.filter((tab) => shown.includes(tab.id) || recent.includes(tab.id))
	);

	$effect(() => workbench.refreshContext());

	// A page keeps the same `params` and `query` objects until its address changes. New ones for a new
	// title or a tab that moved would make every page load its data again. Nothing renders from the
	// map itself.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const pages = new Map<string, { url: string; view: ResolvedView }>();
	function resolve(id: string, url: string): ResolvedView | null {
		const known = pages.get(id);
		if (known?.url === url) return known.view;
		const view = workbench.views.resolve(url);
		if (view) pages.set(id, { url, view });
		else pages.delete(id);
		return view;
	}

	// The divider: drag, or arrow keys when focused. Double click goes back to half and half.
	let grid: HTMLElement | undefined = $state();
	let resizing = false;
	function startResize(event: PointerEvent) {
		resizing = true;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}
	function resize(event: PointerEvent) {
		if (!resizing || !grid) return;
		const box = grid.getBoundingClientRect();
		if (tabs.orientation === 'row') {
			tabs.setRatio((event.clientX - box.left) / box.width);
			return;
		}
		// Below, the strips take their height; only the panes share the rest.
		const strips = grid.querySelectorAll<HTMLElement>('[data-area^="s"]');
		const used = [...strips].reduce((sum, strip) => sum + strip.offsetHeight, 0);
		const first = strips[0]?.offsetHeight ?? 0;
		tabs.setRatio((event.clientY - box.top - first) / (box.height - used));
	}
	const stopResize = () => (resizing = false);
	function nudge(event: KeyboardEvent) {
		const back = tabs.orientation === 'row' ? 'ArrowLeft' : 'ArrowUp';
		const forward = tabs.orientation === 'row' ? 'ArrowRight' : 'ArrowDown';
		if (event.key !== back && event.key !== forward) return;
		event.preventDefault();
		tabs.setRatio(tabs.ratio + (event.key === forward ? 0.05 : -0.05));
	}

	/** Clicking into the other group gives it the focus, and the router follows. */
	function focus(id: string) {
		if (id !== activeId) workbench.show(id);
	}

	// Drop targets while a tab is dragged: the edges of a single group start a split, each group of
	// a split takes the tab in.
	let hot = $state('');
	function over(event: DragEvent, key: string) {
		if (!event.dataTransfer?.types.includes('application/x-miral-tab')) return;
		event.preventDefault();
		hot = key;
	}
	function drop(event: DragEvent, group: Group, orientation?: Orientation) {
		event.preventDefault();
		const id = tabs.dragging;
		tabs.dragging = '';
		hot = '';
		if (!id) return;
		if (split) tabs.moveToGroup(id, group);
		else tabs.splitOff(id, orientation);
		if (tabs.active) workbench.host.navigate(tabs.active.url);
	}
	const targets = $derived<{ key: string; group: Group; orientation?: Orientation; at: string }[]>(
		split
			? [
					{ key: 'g0', group: 0, at: 'inset-0' },
					{ key: 'g1', group: 1, at: 'inset-0' }
				]
			: [
					{ key: 'row', group: 1, orientation: 'row', at: 'inset-y-0 end-0 w-2/5' },
					{ key: 'column', group: 1, orientation: 'column', at: 'inset-x-0 bottom-0 h-2/5' }
				]
	);
</script>

<div
	bind:this={grid}
	class="miral-editors min-h-0 flex-1"
	data-layout={split ? tabs.orientation : 'single'}
	data-dragging={tabs.dragging !== '' || undefined}
	style:--miral-first={split ? `${tabs.ratio}fr` : undefined}
	style:--miral-second={split ? `${1 - tabs.ratio}fr` : undefined}
>
	{#if split}
		<!-- A focusable separator is the ARIA window splitter widget; Svelte only knows static roles. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			class="miral-divider"
			data-orientation={tabs.orientation}
			role="separator"
			tabindex="0"
			aria-label={resizeLabel}
			aria-orientation={tabs.orientation === 'row' ? 'vertical' : 'horizontal'}
			aria-valuemin={Math.round(MIN_RATIO * 100)}
			aria-valuemax={Math.round((1 - MIN_RATIO) * 100)}
			aria-valuenow={Math.round(tabs.ratio * 100)}
			onpointerdown={startResize}
			onpointermove={resize}
			onpointerup={stopResize}
			onpointercancel={stopResize}
			onkeydown={nudge}
			ondblclick={() => tabs.setRatio(0.5)}
		></div>
	{/if}
	{#each [0, 1] as const as group (group)}
		{#if group === 0 || split}
			<div class="min-w-0" data-area={`s${group}`}>
				{@render strip(group)}
			</div>
		{/if}
	{/each}

	{#if tabs.tabs.length === 0}
		<div class="grid min-h-0 place-items-center overflow-auto p-4" data-area="p0">
			<EditorEmpty {workbench} />
		</div>
	{/if}

	{#each alive as tab (tab.id)}
		{const resolved = $derived(resolve(tab.id, tab.url))}
		{const visible = $derived(shown.includes(tab.id))}
		{const current = $derived(tab.id === activeId)}
		<div
			class={['min-h-0 min-w-0 flex-col', visible ? 'flex' : 'hidden']}
			inert={!visible}
			data-editor={tab.id}
			data-area={`p${split ? tab.group : 0}`}
			data-focused={current || undefined}
			onpointerdowncapture={() => focus(tab.id)}
		>
			<div
				class="miral-page min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-(--miral-pad)"
			>
				{#if resolved}
					<ViewSlot loader={workbench.loader} definition={resolved.definition} {loadError}>
						{#snippet children(View)}
							<!-- A page that throws stays inside its own pane: the tabs, menus and other
						     pages keep working, and the supervisor counts the error. -->
							<svelte:boundary
								onerror={(e) => workbench.supervisor.fail(resolved.definition.type, e)}
							>
								<ViewHost tabId={tab.id} active={current} {visible}>
									<!-- Another record in the same tab is another page: nothing typed may move along. -->
									{#key tab.url.split('?')[0]}
										<View
											params={resolved.params}
											query={resolved.query}
											active={current}
											tabId={tab.id}
										/>
									{/key}
								</ViewHost>
								{#snippet failed(_error, reset)}
									<div role="alert" class="flex flex-col items-start gap-2">
										<p class="text-danger">{crashLabels.message}</p>
										<Button variant="outline" onclick={reset}>{crashLabels.retry}</Button>
									</div>
								{/snippet}
							</svelte:boundary>
						{/snippet}
					</ViewSlot>
				{:else if current}
					{@render fallback?.()}
				{/if}
			</div>
		</div>
	{/each}

	{#if tabs.dragging !== ''}
		{#each split ? [0, 1] : [0] as group (group)}
			<div class="pointer-events-none relative z-10" data-area={`p${group}`} aria-hidden="true">
				{#each targets.filter((target) => !split || target.group === group) as target (target.key)}
					<div
						class="pointer-events-auto absolute {target.at} flex items-center justify-center text-(length:--miral-text) text-primary {hot ===
						target.key
							? 'border-2 border-primary bg-primary/10'
							: ''}"
						role="presentation"
						ondragover={(event) => over(event, target.key)}
						ondragleave={() => (hot = '')}
						ondrop={(event) => drop(event, target.group, target.orientation)}
					>
						{#if hot === target.key}{dropLabel}{/if}
					</div>
				{/each}
			</div>
		{/each}
	{/if}
</div>
