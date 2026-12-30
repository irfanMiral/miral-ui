<script module lang="ts">
	export interface ChartSeries {
		id: string;
		label: string;
		/** One value per point. Fewer when the rest has not happened yet: the line ends there. */
		values: number[];
		/** Only there to compare with, like the period before: drawn in grey. */
		quiet?: boolean;
	}
</script>

<script lang="ts">
	import { ticksFor } from '../utils/scale';

	interface Props {
		/** Names the chart for screen readers. */
		label: string;
		/** `line` for change over time, `bar` for a few things to compare. */
		kind?: 'line' | 'bar';
		/** What stands under the plot, one per value. */
		points: string[];
		/** All in one unit: a chart has one axis. At most six. */
		series: ChartSeries[];
		/** A value in full, like money with its currency. */
		format?: (value: number) => string;
		/** The same for the axis, shorter. */
		formatAxis?: (value: number) => string;
	}

	const {
		label,
		kind = 'line',
		points,
		series,
		format = String,
		formatAxis = format
	}: Props = $props();

	let active = $state<number>();

	const ticks = $derived(ticksFor(series.flatMap((s) => s.values)));
	/** Without a single value the axis has no scale to tell, only its zero. */
	const flat = $derived(series.every((s) => s.values.every((v) => v === 0)));
	/** What is only there to compare with lies under the rest. */
	const layers = $derived(
		series
			.map((s, order) => ({ ...s, order }))
			.sort((a, b) => Number(b.quiet ?? false) - Number(a.quiet ?? false))
	);
	const low = $derived(ticks[0]);
	const span = $derived(ticks[ticks.length - 1] - low);
	/** Percent from the bottom. */
	const y = (value: number) => ((value - low) / span) * 100;
	const last = $derived(points.length - 1);
	/** Percent from the start. A bar stands in the middle of its slot, a line runs edge to edge. */
	const x = (i: number) =>
		kind === 'bar' ? ((i + 0.5) / points.length) * 100 : last > 0 ? (i / last) * 100 : 50;

	/** One series in the foreground takes the accent; several need colours that tell them apart. */
	const alone = $derived(series.filter((s) => !s.quiet).length === 1);
	const colour = (i: number) => {
		if (series[i].quiet) return 'var(--miral-chart-quiet)';
		return alone ? 'var(--miral-primary)' : `var(--miral-chart-${i + 1})`;
	};
	/** The closing `h0` lets a single value show as a round dot. */
	const path = (values: number[]) =>
		values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${100 - y(v)}`).join('') +
		(values.length === 1 ? 'h0' : '');
	const area = (values: number[]) =>
		`${path(values)}L${x(values.length - 1)} ${100 - y(0)}L${x(0)} ${100 - y(0)}Z`;

	/** About eight labels fit; the rest are read with the pointer. */
	const every = $derived(Math.ceil(points.length / 8));
	const shown = $derived(points.map((text, i) => ({ text, i })).filter(({ i }) => i % every === 0));

	function follow(event: PointerEvent & { currentTarget: HTMLElement }) {
		const box = event.currentTarget.getBoundingClientRect();
		const from = (event.clientX - box.left) / box.width;
		const share = getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 - from : from;
		const i = kind === 'bar' ? Math.floor(share * points.length) : Math.round(share * last);
		active = Math.min(last, Math.max(0, i));
	}
	/** The series that have a value there, with their place in the colour order. */
	const at = (i: number) =>
		series
			.map((s, order) => ({ ...s, order, value: s.values[i] }))
			.filter((s): s is typeof s & { value: number } => s.value !== undefined);
	const spoken = (i: number) =>
		`${points[i]}: ${at(i)
			.map((s) => `${s.label} ${format(s.value)}`)
			.join(', ')}`;
</script>

<figure class="miral-chart" data-kind={kind}>
	{#if series.length > 1}
		<figcaption class="miral-chart-legend">
			{#each series as one, i (one.id)}
				<span style:--colour={colour(i)}><i></i>{one.label}</span>
			{/each}
		</figcaption>
	{/if}
	<div class="miral-chart-body">
		<div class="miral-chart-scale" aria-hidden="true">
			{#each ticks as tick (tick)}<span>{flat && tick !== 0 ? '' : formatAxis(tick)}</span>{/each}
		</div>
		<div class="miral-chart-plot">
			{#each ticks as tick (tick)}
				<div
					class="miral-chart-rule"
					data-base={tick === 0 || undefined}
					style:bottom="{y(tick)}%"
				></div>
			{/each}
			{#if kind === 'line'}
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
					{#each layers as one (one.id)}
						{#if alone && !one.quiet}
							<path data-area d={area(one.values)} fill={colour(one.order)} />
						{/if}
						<path data-line d={path(one.values)} stroke={colour(one.order)} />
					{/each}
				</svg>
			{:else}
				<div class="miral-chart-bars" aria-hidden="true">
					{#each points as point, p (p)}
						<div data-active={active === p || undefined} title={point}>
							{#each series as one, i (one.id)}
								{const value = $derived(one.values[p] ?? 0)}
								<span
									data-negative={value < 0 || undefined}
									style:--colour={colour(i)}
									style:bottom="{y(Math.min(0, value))}%"
									style:height="{(Math.abs(value) / span) * 100}%"
									style:--slot={i}
									style:--slots={series.length}
								></span>
							{/each}
						</div>
					{/each}
				</div>
			{/if}
			{#if points.length > 0}
				<!-- A native slider over the plot: arrow keys, touch and screen readers work by themselves. -->
				<input
					class="miral-chart-reader"
					type="range"
					min="0"
					max={last}
					aria-label={label}
					aria-valuetext={spoken(active ?? last)}
					bind:value={() => active ?? last, (i) => (active = i)}
					onpointermove={follow}
					onpointerleave={() => (active = undefined)}
					onfocus={(event) => event.currentTarget.matches(':focus-visible') && (active ??= last)}
					onblur={() => (active = undefined)}
				/>
			{/if}
			{#if active !== undefined}
				{#if kind === 'line'}
					<div class="miral-chart-cross" style:inset-inline-start="{x(active)}%"></div>
					{#each at(active) as one (one.id)}
						<div
							class="miral-chart-dot"
							style:--colour={colour(one.order)}
							style:inset-inline-start="{x(active)}%"
							style:bottom="{y(one.value)}%"
						></div>
					{/each}
				{/if}
				<div
					class="miral-chart-tip"
					data-side={x(active) > 55 ? 'before' : 'after'}
					style:inset-inline-start="{x(active)}%"
					aria-hidden="true"
				>
					<p>{points[active]}</p>
					{#each at(active) as one (one.id)}
						<p style:--colour={colour(one.order)}>
							<i></i><strong>{format(one.value)}</strong>{one.label}
						</p>
					{/each}
				</div>
			{/if}
		</div>
		<div class="miral-chart-points" data-many={shown.length > 5 || undefined} aria-hidden="true">
			{#each shown as { text, i } (i)}
				<span style:inset-inline-start="{x(i)}%">{text}</span>
			{/each}
		</div>
	</div>
</figure>
