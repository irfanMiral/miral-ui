<script lang="ts">
	import { Button } from '@ui-sdk/svelte/button';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { tick, untrack, type Snippet } from 'svelte';
	import { getViewHost } from '../kernel/view-host';
	import { getWorkbench, type FormBar } from '../kernel/workbench.svelte';
	import { createFormDraft } from './form-draft.svelte';
	import { editsOf, rebase, type Values } from './form-values';
	import FormFieldBox from './FormFieldBox.svelte';
	import Panes from './Panes.svelte';
	import TabHeader from './TabHeader.svelte';
	import { pageTitle } from './page-head';
	import type { RichTextEditor } from '../controls/rich-text-types';
	import type { FormField, FormLabels, PaneTab } from './types';

	interface Props {
		/** The tab this form lives in (ViewProps.tabId); unsaved changes are reported against it. */
		tabId: string;
		fields: FormField[];
		/** The saved values. Change it (after a reload) and the form shows them, under unsaved edits. */
		initial: Values;
		/** Saves the values. Throw to show an error and keep the form open. */
		submit: (values: Values) => Promise<void>;
		/** Turns whatever `submit` threw into words for the person. */
		errorText: (error: unknown) => string;
		labels: FormLabels;
		/** Runs after a successful save; usually opens the saved record or closes the tab. */
		onsaved?: (values: Values) => void;
		/** A field the window hides (`part`) is shown anyway when this record already holds a value in it. */
		revealFilled?: boolean;
		/** Show a Cancel button that closes the tab. */
		cancellable?: boolean;
		/** For a form that is one section of a bigger page: it has no title of its own, and the header's
		 *  Save saves it along with the page's other forms. */
		inline?: boolean;
		/** Names the record the draft belongs to, such as its id or `new`. Without it the page address
		 *  is used, which is the same for every record shown in a side pane. */
		draftScope?: string;
		/** What Cancel does instead of closing the tab, for a form shown inside a record. */
		oncancel?: () => void;
		/** A second way to send beside Save, like an invoice issued or kept as a draft: the same checks and
		 *  error places, and one send at a time. Ctrl+S stays Save. */
		alternative?: { label: string; submit: (values: Values) => Promise<void> };
		/** The defaults are a valid answer: allow sending without a change (an action form, not an edit). */
		sendable?: boolean;
		/** Extra content between the fields and the buttons, like a table of lines. */
		extra?: Snippet<[values: Record<string, string>]>;
		/** The group the extra content stands under, when what follows it matters less. Without it the
		 *  extra content comes after all groups. */
		extraAfter?: string;
		/** With `side`, the extra content stands at the head of the wide column, beside the narrow one,
		 *  instead of under both. */
		extraWide?: boolean;
		/** Groups that start closed, for what is set once or seldom. The closed card names its fields. */
		folded?: string[];
		/** Groups for the narrow column beside the others (status, organisation), from 64rem of room; under
		 *  them below that. `sideExtra` stands at the foot of that column. */
		side?: string[];
		/** Puts the parts of a column in tabs of one card. The narrow column does so by itself with two
		 *  or more groups in `side`, a tab each. `groups` are the titles that stand in a tab;
		 *  `content` follows them. */
		tabbed?: { main?: PaneTab[]; side?: PaneTab[] };
		sideExtra?: Snippet<[values: Record<string, string>]>;
		/** Stands at the head of the narrow column. Where the columns stack it comes after the first card
		 *  of the wide column. */
		sideHead?: Snippet<[values: Record<string, string>]>;
		/** The extra content has unsaved changes of its own. */
		extraDirty?: boolean;
		/** Takes the changes of the extra content back, when the person gives up theirs. */
		ondiscard?: () => void;
		/** Optional rich text editor from `@miral-ui/svelte/editor` for `richtext` fields. */
		editor?: RichTextEditor;
	}

	const {
		tabId,
		fields,
		initial,
		revealFilled = false,
		submit,
		errorText,
		labels,
		onsaved,
		cancellable,
		inline = false,
		draftScope,
		oncancel,
		sendable,
		alternative,
		extra,
		extraAfter,
		extraWide = false,
		folded = [],
		side = [],
		tabbed,
		sideExtra,
		sideHead,
		extraDirty = false,
		ondiscard,
		editor
	}: Props = $props();

	/** More fields than this need the whole width. */
	const HALF = 8;
	const workbench = getWorkbench();
	const viewHost = getViewHost();
	const titled = pageTitle();
	const title = $derived(inline ? '' : titled());

	let saved = $state.raw(untrack(() => ({ ...initial })));
	let values = $state<Values>(untrack(() => ({ ...initial })));
	let saving = $state(false);
	let failure = $state('');
	let failureEl = $state<HTMLElement>();

	// A switch always has a value, so it says nothing about whether somebody filled it in.
	const holds = ({ name, type }: FormField) => {
		return type !== 'switch' && !!initial[name];
	};

	// Fields in order, split where the group changes.
	const sections = $derived.by(() => {
		const out: { title: string; fields: FormField[] }[] = [];
		for (const field of fields) {
			if (field.when && !field.when(values)) continue;
			if (!workbench.has(field.part) && !(revealFilled && holds(field))) continue;
			const title = field.group ?? '';
			const last = out[out.length - 1];
			if (last && last.title === title) last.fields.push(field);
			else out.push({ title, fields: [field] });
		}
		return out;
	});
	const grouped = $derived(sections.some((section) => section.title));
	const sidePanes = $derived.by((): PaneTab[] => {
		if (tabbed?.side) return tabbed.side;
		const titles = sections.flatMap(({ title }) => (title && side.includes(title) ? [title] : []));
		return titles.length > 1
			? titles.map((title) => ({ id: title, label: title, groups: [title] }))
			: [];
	});
	const panes = $derived(sidePanes.length > 0 || Boolean(tabbed?.main));
	/** Which cards stand two in a row. A large card has the row to itself, and so has the one before it
	 *  that would be left without a neighbour: no holes. */
	const halves = $derived.by(() => {
		const small = sections.map(
			(section) =>
				!folded.includes(section.title) &&
				section.fields.length <= HALF &&
				!section.fields.some((field) => field.type === 'richtext')
		);
		const out = small.map(() => false);
		for (let at = 0; at + 1 < small.length; at++) {
			const apart = extraInside && sections[at].title === extraAfter;
			if (!small[at] || !small[at + 1] || apart) continue;
			out[at] = out[at + 1] = true;
			at++;
		}
		return out;
	});
	const extraInside = $derived(
		extraAfter !== undefined && sections.some((section) => section.title === extraAfter)
	);

	// A reload that brings new saved values replaces what is on screen, except the person's own edits.
	// The parent builds `initial` fresh on every render, so compare what is in it, not the object.
	let baseline = untrack(() => JSON.stringify(initial));
	$effect(() => {
		const key = JSON.stringify(initial);
		if (key === baseline) return;
		baseline = key;
		const next = JSON.parse(key) as Values;
		untrack(() => {
			// What was typed stays; a field somebody else changed meanwhile is kept apart, to ask about.
			const mine = editsOf(values, saved);
			for (const [name, value] of Object.entries(mine))
				if (next[name] !== saved[name] && next[name] !== value) theirs[name] = next[name];
			values = rebase(values, saved, next);
			saved = next;
		});
	});

	/** What others saved in fields this person has typed in. */
	let theirs = $state<Values>({});
	const elsewhere = $derived(
		fields.filter(
			(field) =>
				field.name in theirs &&
				values[field.name] !== theirs[field.name] &&
				values[field.name] !== saved[field.name]
		)
	);
	const settle = (name: string, take: boolean) => {
		if (take) values[name] = theirs[name];
		delete theirs[name];
	};

	const differs = (from: Values) => fields.some((field) => from[field.name] !== saved[field.name]);
	const dirty = $derived(extraDirty || differs(values));
	$effect(() => {
		if (dirty) workbench.tabs.dirty.add(tabId);
		else workbench.tabs.dirty.delete(tabId);
		return () => workbench.tabs.dirty.delete(tabId);
	});

	// Off for action forms and without labels.
	const draft = createFormDraft({
		enabled: () => Boolean(labels.draft) && !inline && !sendable,
		key: () => {
			const scope = draftScope ?? (viewHost?.embedded ? viewHost.tabId : location.pathname);
			return `${scope}#${fields.map((field) => field.name).join(',')}`;
		},
		values: () => {
			const edits = editsOf(values, saved);
			for (const field of fields) if (field.type === 'password') delete edits[field.name];
			return edits;
		},
		dirty: () => dirty,
		differs: (kept) => differs({ ...values, ...kept }),
		restore: (kept) => (values = { ...values, ...kept })
	});

	function enter(field: FormField, next: string) {
		const before = field.fills?.(values[field.name]) ?? {};
		values[field.name] = next;
		for (const [name, value] of Object.entries(field.fills?.(next) ?? {})) {
			if (!values[name] || values[name] === before[name]) values[name] = value;
		}
	}

	function discard() {
		values = { ...saved };
		ondiscard?.();
	}
	const cancel = () => (oncancel ? oncancel() : void workbench.close(tabId));

	// In a tab a form hands its Save and Discard to the tab's header, which shows them on every page.
	// Action forms and forms outside a tab (a dialog) keep their own.
	let formEl: HTMLFormElement | undefined = $state();
	// A record page of a module the person may only read: fields are shown, nothing can be saved.
	const readOnly = $derived(viewHost ? !workbench.mayWrite(viewHost.tabId) : false);
	const inShell = $derived(Boolean(viewHost) && !sendable && !readOnly);
	$effect(() => {
		const id = viewHost?.tabId;
		if (!inShell || !id) return;
		let live = true;
		const bar: FormBar = {
			get dirty() {
				return live ? dirty : false;
			},
			get saving() {
				return live ? saving : false;
			},
			get saveLabel() {
				return live && saving ? labels.saving : labels.save;
			},
			get alternative() {
				return alternative
					? {
							label: alternative.label,
							save: async () => (formEl?.reportValidity() ? await send(alternative.submit) : false)
						}
					: undefined;
			},
			cancelLabel: labels.cancel,
			applyLabel: labels.apply,
			unsavedLabel: labels.unsaved,
			keepLabel: labels.keep,
			get name() {
				return live ? title || sections[0]?.title || '' : '';
			},
			get failure() {
				return live ? failure : '';
			},
			focus: () => failureEl?.scrollIntoView({ block: 'nearest' }),
			save: async () => (formEl?.reportValidity() ? await send() : false),
			// A new record closes its tab; an open one goes back to what was saved.
			cancel: () => (cancellable ? cancel() : discard())
		};
		const off = workbench.forms.add(id, bar);
		return () => {
			live = false;
			off();
		};
	});

	/** Sends the values; true when the server took them. */
	async function send(run = submit): Promise<boolean> {
		if (saving) return false;
		saving = true;
		failure = '';
		try {
			const sent = { ...values };
			await run(sent);
			saved = sent;
			draft.drop();
			workbench.panel.notify('success', labels.saved);
			onsaved?.(sent);
			return true;
		} catch (error) {
			failure = errorText(error);
			// Save is at the foot of the page, and what went wrong is said at its head.
			void tick().then(() => failureEl?.scrollIntoView({ block: 'nearest' }));
			return false;
		} finally {
			saving = false;
		}
	}

	/** "Notes" over "Note": a label that only repeats the card above it. */
	function saysTheSame(label: string, title?: string): boolean {
		const a = label.trim().toLocaleLowerCase();
		const b = (title ?? '').trim().toLocaleLowerCase();
		return !!b && (a === b || a.startsWith(b) || b.startsWith(a));
	}

	function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		void send();
	}

	/** The quiet hint of a closed card is left out when it does not fit whole, never cut half way. */
	function leftOutWhenCut(node: HTMLElement) {
		const check = () => {
			node.style.visibility = 'visible';
			node.style.visibility = node.scrollWidth > node.clientWidth ? 'hidden' : 'visible';
		};
		check();
		const seen = new ResizeObserver(check);
		seen.observe(node);
		return () => seen.disconnect();
	}
</script>

{#snippet boxes(list: FormField[])}
	{#each list as field (field.name)}
		<FormFieldBox
			{field}
			bind:value={() => values[field.name], (next) => enter(field, next)}
			{values}
			source={typeof field.source === 'function' ? field.source(values) : field.source}
			richText={labels.richText}
			{editor}
			calendar={labels.calendar}
			elsewhere={labels.elsewhere && elsewhere.includes(field)
				? {
						text: labels.elsewhere.note(field.label),
						keep: labels.elsewhere.keep,
						take: labels.elsewhere.take,
						onkeep: () => settle(field.name, false),
						ontake: () => settle(field.name, true)
					}
				: undefined}
		/>
	{/each}
{/snippet}

{#snippet card(section: (typeof sections)[number], at: number, whole: boolean)}
	{#if section.title && folded.includes(section.title)}
		<!-- The browser cannot point at a wrong field in a closed card, so it opens first. -->
		<details
			class="miral-card group col-span-full"
			oninvalidcapture={(event) => (event.currentTarget.open = true)}
		>
			<summary class="flex cursor-pointer list-none items-center gap-2">
				<ChevronRightIcon
					class="size-4 shrink-0 group-open:rotate-90 rtl:-scale-x-100"
					aria-hidden="true"
				/>
				<h2 class="m-0 shrink-0 text-base font-semibold">{section.title}</h2>
				<span
					class="min-w-0 overflow-hidden whitespace-nowrap text-muted-foreground group-open:hidden"
					{@attach leftOutWhenCut}
				>
					{section.fields
						.map((field) => field.label)
						.filter((label) => label !== section.title)
						.join(', ')}
				</span>
			</summary>
			<div class="mt-3">{@render columns(section.fields)}</div>
		</details>
	{:else}
		<!-- A card of one field that is named like the card says it once: the second name is for screen readers. -->
		<section
			class={[
				'miral-card',
				(whole || !halves[at]) && 'col-span-full',
				section.fields.length === 1 &&
					saysTheSame(section.fields[0].label, section.title) &&
					'miral-quiet'
			]}
		>
			{#if section.title}<h2 class="mb-3 text-base font-semibold">{section.title}</h2>{/if}
			{@render columns(section.fields)}
		</section>
	{/if}
	{#if extra && extraInside && section.title === extraAfter}{@render more()}{/if}
{/snippet}

{#snippet pane(list: PaneTab[])}
	<Panes panes={list}>
		{#snippet panel(id)}
			{const tab = $derived(list.find((one) => one.id === id))}
			{#each sections.filter( (one) => tab?.groups?.includes(one.title ?? '') ) as section (section.title)}
				{#if tab?.groups?.length === 1}
					{@render columns(section.fields)}
				{:else}
					<section>
						<h2 class="mb-3 text-base font-semibold">{section.title}</h2>
						{@render columns(section.fields)}
					</section>
				{/if}
			{/each}
			{@render tab?.content?.(values)}
		{/snippet}
	</Panes>
{/snippet}

{#snippet columns(list: FormField[])}
	<div class="miral-fieldroom"><div class="miral-fields">{@render boxes(list)}</div></div>
{/snippet}

{#snippet more()}
	<div class="col-span-full flex min-w-0 flex-col gap-4 empty:hidden">
		{@render extra?.(values)}
	</div>
{/snippet}

{#if title}
	<!-- A form that is the whole page, like a new record, starts like every other page. -->
	<div
		class="sticky -top-4 z-10 -mx-4 -mt-4 mb-4 md:-top-(--miral-pad) md:-mx-(--miral-pad) md:-mt-(--miral-pad) md:mb-(--miral-pad)"
	>
		<TabHeader {title} />
	</div>
{/if}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<form
	bind:this={formEl}
	method="POST"
	{onsubmit}
	onkeydown={(event) => {
		const mod = event.ctrlKey || event.metaKey;
		const save = event.key.toLowerCase() === 's';
		// In a tab the header's Save does it for every form of the page.
		if (readOnly || !mod || (!save && event.key !== 'Enter') || (save && inShell)) return;
		event.preventDefault();
		event.currentTarget.requestSubmit();
	}}
	class={[
		// On a page of its own fields need a card too; inside a section that section is the card.
		viewHost && !grouped && 'miral-card',
		'miral-form'
	]}
>
	<fieldset disabled={readOnly} class="miral-formparts">
		<!-- A form outside a tab (a dialog, an action) has its buttons at its head, where the eye starts. -->
		{#if !inShell && !readOnly}
			<div class="miral-formbar col-span-full">
				{#if cancellable}
					<Button type="button" data-variant="ghost" onclick={cancel}>{labels.cancel}</Button>
				{/if}
				{#if alternative}
					<Button
						type="button"
						data-variant="outline"
						disabled={saving || (!dirty && !sendable)}
						onclick={() => formEl?.reportValidity() && void send(alternative.submit)}
					>
						{alternative.label}
					</Button>
				{/if}
				<Button
					type="submit"
					data-variant={inline && !sendable ? 'outline' : 'solid'}
					disabled={saving || (!dirty && !sendable)}
				>
					{saving ? labels.saving : labels.save}
				</Button>
			</div>
		{/if}

		{#if draft.offered && labels.draft}
			<p role="status" class="col-span-full flex items-center gap-3 rounded-ui bg-muted px-3 py-2">
				<span class="me-auto">{labels.draft.found}</span>
				<Button type="button" data-variant="ghost" onclick={() => draft.drop()}>
					{labels.draft.discard}
				</Button>
				<Button type="button" data-variant="outline" onclick={() => draft.restore()}>
					{labels.draft.restore}
				</Button>
			</p>
		{/if}

		{#if failure}
			<p
				bind:this={failureEl}
				role="alert"
				class="col-span-full rounded-ui bg-danger/10 px-3 py-2 text-danger"
			>
				{failure}
			</p>
		{/if}

		<!-- Grouped fields sit in cards with a heading, like the sections of an ERP record. -->
		{#if grouped && side.length > 0}
			<div class="miral-formwide col-span-full" data-panes={panes ? '' : undefined}>
				<div>
					{#if tabbed?.main}
						{@render pane(tabbed.main)}
					{:else}
						{#if extra && extraWide && !extraInside}{@render more()}{/if}
						{#each sections.filter((one) => !side.includes(one.title)) as section (section.title)}
							{@render card(section, sections.indexOf(section), true)}
						{/each}
					{/if}
				</div>
				<div>
					{#if sideHead}<div data-head>{@render sideHead(values)}</div>{/if}
					{#if sidePanes.length > 0}
						{@render pane(sidePanes)}
					{:else}
						{#each sections.filter((one) => side.includes(one.title)) as section (section.title)}
							{@render card(section, sections.indexOf(section), true)}
						{/each}
					{/if}
					{@render sideExtra?.(values)}
				</div>
			</div>
		{:else if grouped}
			{#each sections as section, at (section.title)}
				{@render card(section, at, false)}
			{/each}
		{:else}
			<div class="col-span-full">{@render columns(sections[0]?.fields ?? [])}</div>
		{/if}

		{#if extra && !extraInside && !tabbed?.main && !(extraWide && grouped && side.length > 0)}{@render more()}{/if}
	</fieldset>
</form>
