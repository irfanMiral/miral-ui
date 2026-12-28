<script lang="ts">
	import TabHeader from './TabHeader.svelte';
	import { setHeaded } from './page-head';
	import type { Snippet } from 'svelte';
	import SegmentedControl from '../controls/SegmentedControl.svelte';

	interface StageSize {
		value: string;
		label: string;
		/** Width of the screen it stands for, in pixels. */
		width: number;
	}

	interface Props {
		title: string;
		/** Status chip next to the title. */
		badge?: Snippet;
		/** Buttons at the right end of the header. */
		actions?: Snippet;
		/** What the work is done with. It scrolls by itself, beside the stage. */
		side: Snippet;
		/** Address of the page on the stage. */
		src: string;
		/** Names the stage for screen readers. */
		stageLabel: string;
		/** Screens the page can be seen on, and what the choice is called. */
		sizes: StageSize[];
		sizesLabel: string;
		size?: string;
		/** At the end of the row above the stage. */
		tools?: Snippet;
		/** What the page on the stage says with `parent.postMessage`. */
		onmessage?: (data: unknown) => void;
	}

	let {
		title,
		badge,
		actions,
		side,
		src,
		stageLabel,
		sizes,
		sizesLabel,
		size = $bindable(sizes[0]?.value ?? ''),
		tools,
		onmessage
	}: Props = $props();
	setHeaded();

	let frame = $state<HTMLIFrameElement>();
	let room = $state({ width: 0, height: 0 });
	const width = $derived(sizes.find((one) => one.value === size)?.width ?? 0);
	// A screen wider than the pane is shown smaller, never cut.
	const scale = $derived(width && room.width ? Math.min(1, room.width / width) : 1);
	const origin = () => new URL(src, location.href).origin;

	/** Says something to the page on the stage. */
	export function post(data: unknown) {
		frame?.contentWindow?.postMessage(data, origin());
	}

	function heard(event: MessageEvent) {
		if (event.source === frame?.contentWindow && event.origin === origin()) onmessage?.(event.data);
	}
</script>

<svelte:window onmessage={heard} />

<!-- Work on the left, what comes of it on the right: a store being arranged, a letter being written. -->
<div
	class="miral-record @container -m-4 flex h-[calc(100%+2rem)] min-h-96 flex-col md:-m-(--miral-pad) md:h-[calc(100%+2*var(--miral-pad))]"
>
	<TabHeader {title} {badge} end={actions} />
	<div
		class="flex min-h-0 flex-1 flex-col overflow-y-auto @3xl:grid @3xl:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)] @3xl:overflow-hidden"
	>
		<div class="flex min-w-0 flex-col gap-4 p-4 md:p-(--miral-pad) @3xl:overflow-y-auto">
			{@render side()}
		</div>
		<div class="flex h-[80vh] min-w-0 flex-col bg-muted @3xl:h-auto @3xl:min-h-0">
			<div
				class="miral-toolbar flex min-h-(--miral-bar) shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 max-md:py-1.5 md:px-(--miral-pad)"
			>
				<SegmentedControl
					aria-label={sizesLabel}
					items={sizes.map(({ value, label }) => ({ value, label }))}
					bind:value={size}
				/>
				{@render tools?.()}
			</div>
			<div
				class="flex min-h-0 flex-1 justify-center overflow-hidden"
				bind:clientWidth={null, (value) => (room.width = value ?? 0)}
				bind:clientHeight={null, (value) => (room.height = value ?? 0)}
			>
				<iframe
					bind:this={frame}
					{src}
					title={stageLabel}
					class="shrink-0 origin-top border-0 bg-surface"
					style:width={`${width}px`}
					style:height={`${room.height / scale}px`}
					style:transform={`scale(${scale})`}
				></iframe>
			</div>
		</div>
	</div>
</div>
