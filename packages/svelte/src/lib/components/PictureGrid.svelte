<script lang="ts" module>
	export interface Picture {
		id: string;
		/** Without an address the tile shows `text` instead, like the state of an upload. */
		src?: string | null;
		alt: string;
		text?: string;
		/** A word on the picture, like "Cover". */
		badge?: string;
	}
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { moveItem } from '../utils/move-item';

	interface Props {
		items: Picture[];
		label?: string;
		/** Buttons under a picture. */
		actions?: Snippet<[Picture, number]>;
		/** Makes every picture a button that is named by its `alt`. */
		onpick?: (id: string) => void;
		/** The picture that is taken now. */
		chosen?: string;
		/** Lets people reorder pictures by dragging or with Alt and the arrow keys. */
		onreorder?: (ids: string[]) => void;
		/** Gives the first picture a larger tile when the grid has room. */
		lead?: boolean;
	}

	const { items, label, actions, onpick, chosen, onreorder, lead = false }: Props = $props();
	/** The pictures that could not be loaded: they show the letters of their name, as the list does. */
	let broken = $state(new Set<string>());
	let list = $state<HTMLUListElement>();

	const canReorder = $derived(Boolean(onreorder) && items.length > 1);
	const DRAG_THRESHOLD = 6;

	interface DragState {
		id: string;
		alt: string;
		startX: number;
		startY: number;
		x: number;
		y: number;
		active: boolean;
		overId?: string;
		edge?: 'before' | 'after';
		targetIndex?: number;
	}

	let dragging = $state<DragState>();
	let suppressClick = false;
	let stopListeners: (() => void) | undefined;

	$effect(() => () => stopListeners?.());

	const letters = (name: string) =>
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();

	const tile = (id: string) =>
		(broken.has(id) ? 'miral-picture-tile miral-picture-broken ' : 'miral-picture-tile ') +
		'relative flex items-center justify-center overflow-hidden rounded-ui bg-muted';

	function targetFor(fromId: string, overId: string, edge: 'before' | 'after'): number | undefined {
		const fromIndex = items.findIndex((item) => item.id === fromId);
		const overIndex = items.findIndex((item) => item.id === overId);
		if (fromIndex < 0 || overIndex < 0) return undefined;
		const rawSlot = edge === 'before' ? overIndex : overIndex + 1;
		const targetIndex = rawSlot > fromIndex ? rawSlot - 1 : rawSlot;
		return targetIndex === fromIndex ? undefined : targetIndex;
	}

	function hitTest(
		clientX: number,
		clientY: number
	): { id: string; edge: 'before' | 'after' } | undefined {
		if (!list) return undefined;
		const tiles = [...list.querySelectorAll<HTMLElement>(':scope > li[data-picture]')];
		if (!tiles.length) return undefined;

		let best: { el: HTMLElement; rect: DOMRect; dist: number } | undefined;
		for (const el of tiles) {
			const rect = el.getBoundingClientRect();
			const dx =
				clientX < rect.left ? rect.left - clientX : clientX > rect.right ? clientX - rect.right : 0;
			const dy =
				clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
			const dist = dx * dx + dy * dy;
			if (!best || dist < best.dist) best = { el, rect, dist };
			if (dist === 0) break;
		}
		if (!best) return undefined;

		const id = best.el.dataset.picture;
		if (!id) return undefined;
		const rtl = getComputedStyle(list).direction === 'rtl';
		const before = rtl
			? clientX > best.rect.left + best.rect.width / 2
			: clientX < best.rect.left + best.rect.width / 2;
		return { id, edge: before ? 'before' : 'after' };
	}

	function endDrag(commit: boolean) {
		const state = dragging;
		stopListeners?.();
		stopListeners = undefined;
		dragging = undefined;
		if (!state?.active) return;

		suppressClick = true;
		queueMicrotask(() => (suppressClick = false));

		if (commit && state.targetIndex !== undefined && onreorder) {
			const next = moveItem(items, state.id, state.targetIndex).map((item) => item.id);
			onreorder(next);
		}
	}

	function startDrag(event: PointerEvent, item: Picture) {
		if (!canReorder || event.button !== 0) return;
		stopListeners?.();
		dragging = {
			id: item.id,
			alt: item.alt,
			startX: event.clientX,
			startY: event.clientY,
			x: event.clientX,
			y: event.clientY,
			active: false
		};

		const onMove = (move: PointerEvent) => {
			if (!dragging) return;
			const active =
				dragging.active ||
				Math.hypot(move.clientX - dragging.startX, move.clientY - dragging.startY) >=
					DRAG_THRESHOLD;
			if (!active) return;
			move.preventDefault();
			const hit = hitTest(move.clientX, move.clientY);
			const targetIndex = hit ? targetFor(dragging.id, hit.id, hit.edge) : undefined;
			dragging = {
				...dragging,
				active: true,
				x: move.clientX,
				y: move.clientY,
				overId: targetIndex !== undefined ? hit?.id : undefined,
				edge: targetIndex !== undefined ? hit?.edge : undefined,
				targetIndex
			};
		};
		const onUp = () => endDrag(true);
		const onCancel = () => endDrag(false);
		const onKey = (key: KeyboardEvent) => {
			if (key.key !== 'Escape') return;
			key.preventDefault();
			endDrag(false);
		};

		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		window.addEventListener('pointercancel', onCancel);
		window.addEventListener('keydown', onKey);
		stopListeners = () => {
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			window.removeEventListener('pointercancel', onCancel);
			window.removeEventListener('keydown', onKey);
		};
	}

	async function onTileKeydown(event: KeyboardEvent, item: Picture, index: number) {
		if (!canReorder || !event.altKey || !onreorder) return;
		let to: number | undefined;
		if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') to = index - 1;
		else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') to = index + 1;
		else if (event.key === 'Home') to = 0;
		else if (event.key === 'End') to = items.length - 1;
		else return;

		event.preventDefault();
		const clamped = Math.max(0, Math.min(items.length - 1, to));
		if (clamped === index) return;

		const next = moveItem(items, item.id, clamped).map((one) => one.id);
		onreorder(next);
		await tick();
		const escaped = CSS.escape(item.id);
		list
			?.querySelector<HTMLElement>(`:scope > li[data-picture="${escaped}"] [data-picture-surface]`)
			?.focus();
	}

	function pick(id: string) {
		if (suppressClick) return;
		onpick?.(id);
	}
</script>

{#snippet inside(item: Picture)}
	{#if item.src && broken.has(item.id)}
		<span
			role="img"
			aria-label={item.alt}
			class="flex size-16 items-center justify-center rounded-full bg-surface text-base text-muted-foreground"
		>
			<span aria-hidden="true">{letters(item.alt)}</span>
		</span>
	{:else if item.src}
		<img
			onerror={() => (broken = new Set([...broken, item.id]))}
			src={item.src}
			alt={onpick || canReorder ? '' : item.alt}
			loading="lazy"
			draggable="false"
			class={onpick ? 'size-full object-contain' : 'size-full object-cover'}
		/>
	{:else}
		<span class="px-2 text-center text-xs text-muted-foreground">{item.text}</span>
	{/if}
	{#if item.badge}
		<span
			class="absolute start-1 top-1 rounded-[max(0px,calc(var(--miral-radius)-var(--miral-space)))] bg-surface px-1.5 py-0.5 text-xs"
		>
			{item.badge}
		</span>
	{/if}
{/snippet}

<ul
	bind:this={list}
	aria-label={label}
	data-lead={lead || undefined}
	data-reorderable={canReorder || undefined}
	class="miral-pictures m-0 grid w-full list-none gap-3 p-0"
>
	{#each items as item, index (item.id)}
		<li
			data-picture={item.id}
			data-dragged={(dragging?.active && dragging.id === item.id) || undefined}
			data-drop={dragging?.active && dragging.overId === item.id ? dragging.edge : undefined}
			class="miral-picture relative flex min-w-0 flex-col gap-2"
		>
			{#if onpick}
				<button
					type="button"
					data-picture-surface
					aria-label={item.alt}
					aria-pressed={item.id === chosen}
					aria-keyshortcuts={canReorder
						? 'Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End'
						: undefined}
					title={item.alt}
					onclick={() => pick(item.id)}
					onpointerdown={(event) => startDrag(event, item)}
					onkeydown={(event) => void onTileKeydown(event, item, index)}
					class={[
						tile(item.id),
						'cursor-pointer border-0 p-0 outline-offset-2 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-ring',
						canReorder && 'select-none',
						item.id === chosen && 'outline-2 outline-ring'
					]}
				>
					{@render inside(item)}
				</button>
				<span class="truncate text-xs text-muted-foreground" aria-hidden="true">{item.alt}</span>
			{:else if canReorder}
				<!-- Focusable surface for keyboard reordering (Alt+arrows/Home/End) when no onpick button exists. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					role="group"
					data-picture-surface
					tabindex="0"
					aria-label={item.alt}
					aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End"
					onpointerdown={(event) => startDrag(event, item)}
					onkeydown={(event) => void onTileKeydown(event, item, index)}
					class={[
						tile(item.id),
						'cursor-grab outline-offset-2 select-none focus-visible:outline-2 focus-visible:outline-ring'
					]}
				>
					{@render inside(item)}
				</div>
			{:else}
				<div class={tile(item.id)}>{@render inside(item)}</div>
			{/if}
			{#if actions}<div class="flex flex-wrap gap-1">{@render actions(item, index)}</div>{/if}
		</li>
	{/each}
</ul>

{#if dragging?.active}
	<div
		class="miral-drag-ghost"
		aria-hidden="true"
		style:translate="{dragging.x + 12}px {dragging.y + 8}px"
	>
		{dragging.alt}
	</div>
{/if}
