<script lang="ts">
	import {
		BarList,
		Button,
		Chart,
		Columns,
		DatePicker,
		DateRangePicker,
		Empty,
		Field,
		Fields,
		PageView,
		Section,
		SegmentedControl,
		StatGrid,
		addDays,
		daysOf,
		formatDate,
		periodsOf,
		previousRange,
		type DayRange
	} from '../lib';

	const periods = periodsOf('2026-01-15');
	const calendar = { open: 'Open calendar', previous: 'Previous month', next: 'Next month' };
	let range = $state<DayRange | null>(periods.last30);
	let day = $state('2026-01-15');
	let measure = $state('sales');

	/** Made-up figures that stay the same for a day. */
	const wave = (day: string, size: number) => {
		const n = Date.parse(day) / 86_400_000;
		return Math.round(size * (1 + 0.45 * Math.sin(n * 0.9) + 0.25 * Math.sin(n * 2.3)));
	};
	const euro = (value: number) => `€${value.toLocaleString('en')}`;
	const days = $derived(daysOf(range ?? periods.last30));
	const before = $derived(daysOf(previousRange(range ?? periods.last30)));
	const size = $derived(measure === 'sales' ? 9000 : 45);
	const total = $derived(days.reduce((sum, d) => sum + wave(d, 9000), 0));
</script>

<PageView title="Dashboard">
	<!-- Controls that decide the figures stand in the header; where they do not fit they fold behind
	     one Filter button. -->
	{#snippet tools()}
		<DateRangePicker
			bind:value={range}
			labels={{ ...calendar, from: 'From', to: 'To' }}
			presets={[
				{ id: 'today', label: 'Today', value: periods.today },
				{ id: 'yesterday', label: 'Yesterday', value: periods.yesterday },
				{ id: 'week', label: 'This week', value: periods.week },
				{ id: 'last30', label: 'Last 30 days', value: periods.last30 }
			]}
		/>
	{/snippet}
	<StatGrid
		items={[
			{
				label: 'Sales',
				value: euro(total),
				change: { text: '+12%', tone: 'success' },
				hint: 'vs the days before'
			},
			{ label: 'Orders', value: String(days.length * 45), change: { text: '-3%', tone: 'danger' } },
			{ label: 'Average order', value: '€198', hint: 'Unchanged' },
			{ label: 'Low stock', value: '4', href: '/list' }
		]}
	/>
	<Section title="Sales over time">
		{#snippet actions()}
			<SegmentedControl
				aria-label="Measure"
				bind:value={measure}
				items={[
					{ value: 'sales', label: 'Sales' },
					{ value: 'orders', label: 'Orders' }
				]}
			/>
		{/snippet}
		<Chart
			label="Sales over time"
			points={days.map((d) => formatDate(d, 'en'))}
			format={measure === 'sales' ? euro : String}
			series={[
				{ id: 'now', label: 'This period', values: days.map((d) => wave(d, size)) },
				{
					id: 'before',
					label: 'Period before',
					values: before.map((d) => wave(d, size)),
					quiet: true
				}
			]}
		/>
	</Section>
	<Columns size="narrow">
		<Section title="Best products">
			{#snippet actions()}<Button variant="ghost" href="/list">View all</Button>{/snippet}
			<BarList
				label="Best products"
				empty="No sales yet"
				items={[
					{ id: '1', label: 'Latte', value: 8400, text: '€8,400', hint: '88 sold' },
					{ id: '2', label: 'Cheesecake', value: 6100, text: '€6,100', hint: '43 sold' },
					{ id: '3', label: 'Filter coffee', value: 2900, text: '€2,900', hint: '41 sold' }
				]}
			/>
		</Section>
		<Section title="By channel">
			<Chart
				kind="bar"
				label="Sales by channel"
				points={['Till', 'Web', 'Phone', 'Partner']}
				format={euro}
				series={[{ id: 'sales', label: 'Sales', values: [8200, 5400, 1900, 900] }]}
			/>
		</Section>
		<Section title="Returns"><Empty text="No returns in this period" /></Section>
	</Columns>
	<Section title="Sales by source">
		<Chart
			label="Sales by source"
			points={days.slice(-7).map((d) => formatDate(d, 'en'))}
			format={euro}
			kind="bar"
			series={['Till', 'Web', 'Phone'].map((label, i) => ({
				id: label,
				label,
				values: days.slice(-7).map((d) => wave(addDays(d, i * 2), 4000 - i * 1200))
			}))}
		/>
	</Section>
	<Section title="One day">
		<Fields>
			<Field label="Delivery day"><DatePicker bind:value={day} labels={calendar} /></Field>
		</Fields>
	</Section>
</PageView>
