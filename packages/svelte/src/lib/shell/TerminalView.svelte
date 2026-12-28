<script lang="ts">
	import { tick, untrack } from 'svelte';
	import {
		ArrowUpDownIcon,
		Columns3Icon,
		DatabaseIcon,
		EqualIcon,
		HashIcon,
		ListFilterIcon,
		PlayIcon,
		SparklesIcon,
		TagIcon,
		CodeIcon,
		ZapIcon
	} from '@lucide/svelte';
	import type { Component } from 'svelte';
	import type { TerminalResult } from '../kernel/terminal';
	import {
		applySuggestion,
		lex,
		type Suggestion,
		type SuggestKind
	} from '../kernel/terminal-suggest';
	import { deviceStorage } from '../storage/person';
	import { asText } from '../utils/as-text';

	interface Props {
		/** Runs one line; the app decides what it may read and do. */
		run: (line: string) => Promise<TerminalResult>;
		/** What could come next for the line so far. */
		suggest: (line: string) => Suggestion[];
		/** Ready-made lines for people who have never typed one. */
		examples: { label: string; line: string }[];
		labels: {
			input: string;
			placeholder: string;
			help: string;
			examples: string;
			moreRows: (shown: number, total: number) => string;
			empty: string;
			/** Names of the toolbar buttons that start a part of a line. */
			tools: {
				read: string;
				change: string;
				filter: string;
				sort: string;
				limit: string;
				run: string;
			};
			/** "Tab" and friends, shown at the right of the list. */
			keys: string;
		};
		/** History is kept per person, under this key. */
		historyKey?: string;
	}

	const { run, suggest, examples, labels, historyKey = 'miral-terminal' }: Props = $props();

	interface Entry {
		line: string;
		result?: TerminalResult;
	}
	let entries = $state<Entry[]>([]);
	let line = $state('');
	let busy = $state(false);
	let open = $state(false);
	let active = $state(-1);
	let scroll = $state(0);
	let list: HTMLElement | undefined = $state();
	let input: HTMLInputElement | undefined = $state();

	const saved = (): string[] => {
		try {
			return JSON.parse(deviceStorage.getItem(historyKey) ?? '[]') as string[];
		} catch {
			return [];
		}
	};
	let history = $state(saved());
	// Where the arrow keys are in the history; the end means "the line being typed".
	let at = $state(untrack(() => history.length));

	const suggestions = $derived(open && !busy ? suggest(line) : []);
	// Like zsh-autosuggestions: the last line that starts the same way, greyed after the caret.
	const ghost = $derived(
		line.length > 1
			? (history.findLast((h) => h.startsWith(line) && h !== line)?.slice(line.length) ?? '')
			: ''
	);

	const icons: Record<SuggestKind, Component> = {
		keyword: CodeIcon,
		entity: DatabaseIcon,
		field: Columns3Icon,
		command: ZapIcon,
		operator: EqualIcon,
		value: TagIcon,
		template: SparklesIcon
	};
	const kindClass: Record<SuggestKind, string> = {
		keyword: 'text-primary',
		entity: 'text-success',
		field: 'text-foreground',
		command: 'text-warning',
		operator: 'text-muted-foreground',
		value: 'text-success',
		template: 'text-primary'
	};

	const KEYWORDS = new Set([
		'select',
		'from',
		'where',
		'order',
		'by',
		'limit',
		'and',
		'or',
		'not',
		'in',
		'like',
		'is',
		'null',
		'asc',
		'desc',
		'do',
		'today',
		'true',
		'false'
	]);
	/** The line as coloured pieces, like zsh-syntax-highlighting. */
	function pieces(text: string) {
		const out: { text: string; cls: string }[] = [];
		let pos = 0;
		for (const t of lex(text)) {
			if (t.start > pos) out.push({ text: text.slice(pos, t.start), cls: '' });
			const cls =
				t.kind === 'str'
					? 'text-success'
					: t.kind === 'num'
						? 'text-warning'
						: t.kind === 'flag'
							? 'text-danger'
							: t.kind === 'sym'
								? 'text-muted-foreground'
								: KEYWORDS.has(t.text.toLowerCase())
									? 'text-primary font-semibold'
									: t.text.includes('.')
										? 'text-success'
										: '';
			out.push({ text: t.text, cls });
			pos = t.end;
		}
		if (pos < text.length) out.push({ text: text.slice(pos), cls: '' });
		return out;
	}

	function edit(next: string) {
		line = next;
		open = true;
		active = -1;
		void tick().then(() => {
			input?.focus();
			input?.setSelectionRange(next.length, next.length);
			scroll = input?.scrollLeft ?? 0;
		});
	}

	function accept(index: number) {
		const s = suggestions[index];
		if (s) edit(applySuggestion(line, s));
	}

	/** Toolbar: adds the next part of a line where it belongs, then shows what may follow. */
	function add(text: string) {
		const base = line.trimEnd();
		edit(base ? `${base} ${text} ` : `${text} `);
	}

	async function submit() {
		const text = line.trim();
		if (!text || busy) return;
		history = [...history.filter((h) => h !== text), text].slice(-50);
		deviceStorage.setItem(historyKey, JSON.stringify(history));
		at = history.length;
		line = '';
		open = false;
		const entry: Entry = $state({ line: text });
		entries.push(entry);
		busy = true;
		try {
			entry.result = await run(text);
		} finally {
			busy = false;
		}
		await tick();
		list?.scrollTo({ top: list.scrollHeight });
		input?.focus();
	}

	function keys(event: KeyboardEvent) {
		const count = suggestions.length;
		if (event.key === 'Enter') {
			event.preventDefault();
			// Enter takes a suggestion only after the person chose one with the arrows.
			return active >= 0 && count ? accept(active) : void submit();
		}
		if (event.key === 'Escape' && open) {
			event.preventDefault();
			event.stopPropagation();
			open = false;
			return;
		}
		if (event.key === ' ' && event.ctrlKey) {
			event.preventDefault();
			open = true;
			return;
		}
		if (event.key === 'Tab' && count) {
			event.preventDefault();
			return accept(active >= 0 ? active : 0);
		}
		if (
			(event.key === 'ArrowRight' || event.key === 'End') &&
			ghost &&
			input?.selectionStart === line.length
		) {
			event.preventDefault();
			return edit(line + ghost);
		}
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (count) {
				const step = event.key === 'ArrowDown' ? 1 : -1;
				active = (active + step + count) % count;
			} else if (event.key === 'ArrowUp' && at > 0) {
				line = history[--at];
			} else if (event.key === 'ArrowDown' && at < history.length) {
				line = history[++at] ?? '';
			}
		}
	}

	const tone = { info: 'text-muted-foreground', success: 'text-success', error: 'text-danger' };
	const tools = $derived([
		{ id: 'read', text: 'select', icon: DatabaseIcon, label: labels.tools.read },
		{ id: 'change', text: 'do', icon: ZapIcon, label: labels.tools.change },
		{ id: 'filter', text: 'where', icon: ListFilterIcon, label: labels.tools.filter },
		{ id: 'sort', text: 'order by', icon: ArrowUpDownIcon, label: labels.tools.sort },
		{ id: 'limit', text: 'limit', icon: HashIcon, label: labels.tools.limit }
	]);
</script>

<div class="@container flex h-full flex-col font-mono text-sm">
	<div bind:this={list} class="min-h-0 flex-1 overflow-y-auto px-3 py-2">
		{#if entries.length === 0}
			<p class="mb-2 text-muted-foreground">{labels.help}</p>
			<p class="mb-1 text-muted-foreground">{labels.examples}</p>
			<div class="flex flex-wrap gap-1.5">
				{#each examples as example (example.line)}
					<button type="button" class="miral-term-chip" onclick={() => edit(example.line)}>
						<SparklesIcon class="size-3.5 text-primary" aria-hidden="true" />
						{example.label}
					</button>
				{/each}
			</div>
		{/if}
		{#each entries as entry, i (i)}
			<div class="mb-2">
				<div class="whitespace-pre-wrap">
					<span class="text-primary">›</span>
					{#each pieces(entry.line) as piece, p (p)}<span class={piece.cls}>
							{piece.text}
						</span>{/each}
				</div>
				{#if entry.result?.kind === 'text'}
					{#each entry.result.lines as text, n (n)}
						<div class="{tone[entry.result.tone]} whitespace-pre">{text}</div>
					{/each}
				{:else if entry.result?.kind === 'table'}
					{#if entry.result.rows.length === 0}
						<div class="text-muted-foreground">{labels.empty}</div>
					{:else}
						<table class="miral-term-table">
							<thead>
								<tr>
									{#each entry.result.columns as column (column)}<th>{column}</th>{/each}
								</tr>
							</thead>
							<tbody>
								{#each entry.result.rows as row, r (r)}
									<tr>
										{#each entry.result.columns as column (column)}<td>
												{asText(row[column])}
											</td>{/each}
									</tr>
								{/each}
							</tbody>
						</table>
						{#if entry.result.truncated}
							<div class="text-muted-foreground">
								{labels.moreRows(entry.result.rows.length, entry.result.total)}
							</div>
						{/if}
					{/if}
				{:else}
					<div class="text-muted-foreground">…</div>
				{/if}
			</div>
		{/each}
	</div>

	<div class="relative shrink-0 border-t border-border">
		{#if suggestions.length}
			<div class="miral-term-list" role="listbox" aria-label={labels.input}>
				{#each suggestions as s, i (s.label)}
					{@const Icon = icons[s.kind]}
					<div
						id="miral-term-opt-{i}"
						role="option"
						tabindex="-1"
						aria-selected={i === active}
						data-active={i === active || (active < 0 && i === 0) ? '' : undefined}
						class="miral-term-opt"
						onmousedown={(e) => (e.preventDefault(), accept(i))}
					>
						<Icon class="size-4 shrink-0 {kindClass[s.kind]}" aria-hidden="true" />
						<span class="font-medium">{s.label}</span>
						<span class="ms-auto truncate text-muted-foreground">{s.detail}</span>
					</div>
				{/each}
				<div class="miral-term-foot">{labels.keys}</div>
			</div>
		{/if}

		<div class="flex items-center gap-1 border-b border-border/60 px-2 py-1">
			{#each tools as tool (tool.id)}
				<button
					type="button"
					class="miral-term-tool"
					title={tool.label}
					aria-label={tool.label}
					onclick={() => add(tool.text)}
				>
					<tool.icon class="size-4" aria-hidden="true" />
					<span class="hidden @md:inline">{tool.label}</span>
				</button>
			{/each}
			<button
				type="button"
				class="miral-term-tool ms-auto text-primary"
				title={labels.tools.run}
				aria-label={labels.tools.run}
				disabled={!line.trim() || busy}
				onclick={() => void submit()}
			>
				<PlayIcon class="size-4" aria-hidden="true" />
				<span class="hidden @md:inline">{labels.tools.run}</span>
			</button>
		</div>

		<label class="flex items-center gap-2 px-3 py-1.5">
			<span class="text-primary" aria-hidden="true">›</span>
			<span class="relative min-w-0 flex-1">
				<!-- The coloured copy sits under a transparent input, so the caret and selection stay native. -->
				<span class="miral-term-mirror" aria-hidden="true">
					<span style="transform: translateX({-scroll}px)" class="inline-block">
						{#each pieces(line) as piece, p (p)}<span class={piece.cls}>
								{piece.text}
							</span>{/each}<span class="text-muted-foreground/60">{ghost}</span>
					</span>
				</span>
				<input
					bind:this={input}
					class="miral-term-input"
					role="combobox"
					aria-expanded={suggestions.length > 0}
					aria-controls="miral-term-list"
					aria-activedescendant={active >= 0 ? `miral-term-opt-${active}` : undefined}
					aria-autocomplete="list"
					aria-label={labels.input}
					placeholder={labels.placeholder}
					autocomplete="off"
					spellcheck="false"
					bind:value={line}
					oninput={() => ((open = true), (active = -1))}
					onscroll={() => (scroll = input?.scrollLeft ?? 0)}
					onkeyup={() => (scroll = input?.scrollLeft ?? 0)}
					onfocus={() => (open = line.length > 0 || open)}
					onblur={() => (open = false)}
					onkeydown={keys}
				/>
			</span>
		</label>
	</div>
</div>
