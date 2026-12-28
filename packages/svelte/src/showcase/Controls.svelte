<script lang="ts">
	import {
		Checkbox,
		Combobox,
		Lookup,
		MultiSelect,
		DateInput,
		Field,
		Input,
		ColorInput,
		NumberInput,
		PictureInput,
		PageView,
		RadioGroup,
		Section,
		Select,
		Switch,
		Textarea,
		type PictureSource
	} from '../lib';

	const plans = [
		{ value: 'basic', label: 'Basic' },
		{ value: 'pro', label: 'Pro' },
		{ value: 'enterprise', label: 'Enterprise', disabled: true }
	];
	const customers = [
		'Atlas Tools',
		'Blue Rental',
		'Bosphorus Books',
		'Harbour Hotel',
		'Northwind Cafe'
	];

	let text = $state('Northwind Cafe');
	let note = $state('');
	let plan = $state('pro');
	let extras = $state(['large', 'cheese']);
	let speed = $state('basic');
	let customer = $state('');
	let looked = $state('');
	let quantity = $state<number | null>(3);
	let price = $state<number | null>(12.5);
	let day = $state<string | null>('2026-12-22');
	let agreed = $state(true);
	let on = $state(true);
	const grid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4';

	const kept = ['tomato', 'teal', 'goldenrod', 'slateblue'].map((name) => ({
		name,
		src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="${name}"/></svg>`)}`
	}));
	const pictures: PictureSource = {
		search: async (query) => kept.filter((one) => one.name.includes(query.toLowerCase())),
		upload: async (file) => URL.createObjectURL(file),
		errorText: String,
		labels: {
			choose: 'Choose a picture',
			change: 'Change',
			remove: 'Remove',
			upload: 'Upload',
			uploading: 'Uploading',
			search: 'Search pictures',
			empty: 'No pictures',
			address: 'Or the address of a picture',
			apply: 'Use',
			close: 'Close'
		}
	};
</script>

<PageView title="Form controls">
	<Section title="Text">
		<div class={grid}>
			<Field label="Default" hint="Helper text under the control">
				<Input bind:value={text} />
			</Field>
			<Field label="Placeholder"><Input placeholder="Type here" /></Field>
			<Field label="Required"><Input required /></Field>
			<Field label="Invalid" error="This value is not allowed"><Input value="oops" /></Field>
			<Field label="Disabled"><Input value="Locked" disabled /></Field>
			<Field label="Password"><Input type="password" value="secret" /></Field>
			<Field label="Multi-line" class="col-span-full"><Textarea bind:value={note} /></Field>
		</div>
	</Section>
	<Section title="Choice">
		<div class={grid}>
			<Field label="Select"><Select bind:value={plan} items={plans} /></Field>
			<Field label="With placeholder">
				<Select value="" items={plans} placeholder="Pick a plan" />
			</Field>
			<Field label="Invalid" error="Pick a plan"><Select value="" items={plans} /></Field>
			<Field label="Searchable picker" hint="For customers, products and other long lists">
				<Combobox
					bind:value={customer}
					items={customers.map((name) => ({ value: name, label: name }))}
					placeholder="Search a customer"
				/>
			</Field>
			<Field label="Lookup" hint="Asks the server while you type">
				<Lookup
					bind:value={looked}
					source={{
						search: async (query) =>
							customers
								.filter((name) => name.toLowerCase().includes(query.toLowerCase()))
								.map((name) => ({ value: name, label: name })),
						name: (value) => value,
						empty: 'No customer found'
					}}
					placeholder="Search a customer"
				/>
			</Field>
			<Field label="Several picks" hint="One size, any extras">
				<MultiSelect
					bind:value={extras}
					groups={[
						{
							label: 'Size',
							single: true,
							items: [
								{ value: 'small', label: 'Small' },
								{ value: 'large', label: 'Large' }
							]
						},
						{
							label: 'Extras',
							items: [
								{ value: 'cheese', label: 'Cheese' },
								{ value: 'bacon', label: 'Bacon' }
							]
						}
					]}
				/>
			</Field>
			<div class="flex flex-col gap-3">
				<Checkbox bind:checked={agreed} label="Checked" />
				<Checkbox label="Unchecked" />
				<Checkbox label="Disabled" disabled />
				<Checkbox label="Indeterminate" checked="indeterminate" />
			</div>
			<div class="flex flex-col gap-3">
				<Switch bind:checked={on} label="On" />
				<Switch label="Off" />
				<Switch label="Disabled" disabled />
			</div>
			<RadioGroup bind:value={speed} items={plans} aria-label="Plan" />
		</div>
	</Section>
	<Section title="Number and date">
		<div class={grid}>
			<Field label="Quantity"><NumberInput bind:value={quantity} min={0} steppers /></Field>
			<Field label="Colour"><ColorInput value="#1f6feb" pickLabel="Pick a colour" /></Field>
			<Field label="Picture"><PictureInput label="Picture" source={pictures} /></Field>
			<Field label="Price"><NumberInput bind:value={price} min={0} step={0.5} /></Field>
			<Field label="Date"><DateInput bind:value={day} /></Field>
			<Field label="Invalid" error="Pick a date in the future"><DateInput value={null} /></Field>
		</div>
	</Section>
</PageView>
