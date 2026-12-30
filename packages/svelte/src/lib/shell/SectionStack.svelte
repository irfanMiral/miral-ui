<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { untrack, type Snippet } from 'svelte';

	interface Section {
		id: string;
		label: string;
		open: boolean;
		/** The first section of an area: its name is the area's, so it has no head and cannot fold. */
		bare?: boolean;
	}
	interface Props {
		sections: Section[];
		/** Folds or opens one section. */
		onfold: (id: string, open: boolean) => void;
		/** Names the border between two open sections, which is dragged or moved with the arrow keys. */
		resizeLabel: string;
		/** What a section holds. */
		body: Snippet<[string]>;
		/** Icons at the end of a section's head: they show on hover and on focus, and always on touch. */
		tools?: Snippet<[string]>;
		/** How the open sections shared the room last time, as `section=pixels` pairs. */
		sizes?: string;
		/** Told when a border was moved, with the pairs to keep. */
		onsize?: (sizes: string) => void;
	}
	const { sections, onfold, resizeLabel, body, tools, sizes, onsize }: Props = $props();

	const MIN = 48;
	const STEP = 16;
	// The share of the room of each open section; moved only by the borders.
	const read = (text?: string): Record<string, number> =>
		Object.fromEntries(
			(text ?? '')
				.split(',')
				.map((pair) => pair.split('='))
				.filter(([id, size]) => id && Number(size) > 0)
				.map(([id, size]) => [decodeURIComponent(id), Number(size)])
		);
	let weights = $state<Record<string, number>>(untrack(() => read(sizes)));
	const keep = () =>
		onsize?.(
			Object.entries(weights)
				.map(([id, size]) => `${encodeURIComponent(id)}=${Math.round(size)}`)
				.join(',')
		);
	let stack = $state<HTMLElement>();
	let dragging = $state(false);

	// Until a border is moved, an open section asks for what its entries need and the room left is
	// shared; a folded one is only its head, so it sits at the bottom.
	const flexOf = (section: Section) =>
		section.open || section.bare || sections.length === 1
			? weights[section.id]
				? `${weights[section.id]} 1 0px`
				: '1 1 auto'
			: '0 0 auto';

	const open = $derived(sections.filter((one) => one.open));
	const nextOpen = (index: number) => sections.slice(index + 1).find((one) => one.open);

	const heightOf = (id: string) =>
		stack?.querySelector<HTMLElement>(`[data-section="${CSS.escape(id)}"] [data-body]`)
			?.offsetHeight ?? 0;

	// Weights are pixels once someone moves a border, so the others are told theirs first.
	function move(above: string, below: string, by: number) {
		const heights = Object.fromEntries(open.map((one) => [one.id, heightOf(one.id)]));
		const total = heights[above] + heights[below];
		const next = Math.min(Math.max(heights[above] + by, MIN), total - MIN);
		weights = { ...heights, [above]: next, [below]: total - next };
		keep();
	}

	function drag(event: PointerEvent, above: string, below: string) {
		const start = event.clientY;
		const heights = Object.fromEntries(open.map((one) => [one.id, heightOf(one.id)]));
		const total = heights[above] + heights[below];
		const target = event.currentTarget as HTMLElement;
		target.setPointerCapture(event.pointerId);
		dragging = true;
		const over = (move: PointerEvent) => {
			const next = Math.min(Math.max(heights[above] + move.clientY - start, MIN), total - MIN);
			weights = { ...heights, [above]: next, [below]: total - next };
		};
		const end = () => {
			dragging = false;
			keep();
			target.removeEventListener('pointermove', over);
			target.removeEventListener('pointerup', end);
			target.removeEventListener('pointercancel', end);
		};
		target.addEventListener('pointermove', over);
		target.addEventListener('pointerup', end);
		target.addEventListener('pointercancel', end);
	}

	function keys(event: KeyboardEvent, above: string, below: string) {
		const by = event.key === 'ArrowUp' ? -STEP : event.key === 'ArrowDown' ? STEP : 0;
		if (!by) return;
		event.preventDefault();
		move(above, below, by);
	}
</script>

<div class="miral-sections" data-dragging={dragging || undefined} bind:this={stack}>
	{#each sections as section, index (section.id)}
		{const below = $derived(section.open ? nextOpen(index) : undefined)}
		<section
			class="miral-section"
			data-section={section.id}
			data-open={section.open || undefined}
			style:flex={flexOf(section)}
		>
			{#if !section.bare && sections.length > 1}
				<header class="miral-section-head">
					<button
						type="button"
						class="miral-section-toggle"
						aria-expanded={section.open}
						onclick={() => onfold(section.id, !section.open)}
					>
						<ChevronDownIcon class="miral-section-arrow" aria-hidden="true" />
						<span class="truncate">{section.label}</span>
					</button>
					{#if tools}<span class="miral-section-tools">{@render tools(section.id)}</span>{/if}
				</header>
			{/if}
			<div
				class="miral-section-body"
				data-body
				hidden={!section.bare && sections.length > 1 && !section.open}
			>
				{@render body(section.id)}
			</div>
		</section>
		{#if below}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				role="separator"
				aria-orientation="horizontal"
				aria-label={resizeLabel}
				tabindex="0"
				class="miral-section-border"
				onpointerdown={(event) => drag(event, section.id, below.id)}
				onkeydown={(event) => keys(event, section.id, below.id)}
			></div>
		{/if}
	{/each}
</div>
