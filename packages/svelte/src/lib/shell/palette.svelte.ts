import { chordLabel } from '../kernel/chord-label';
import type { PaletteMode, Workbench } from '../kernel/workbench.svelte';
import type { Pages } from './pages.svelte';
import type { PaletteItem, ShellLabels } from './types';

interface Options {
	workbench: Workbench;
	pages: Pages;
	labels: () => ShellLabels;
	/** The parts of the window, for the layout mode. */
	layout: { items: () => PaletteItem[]; run: (value: string) => void };
}

/** What the command palette shows: the pages, the commands, or the open page's own search. */
export function createPalette({ workbench, pages, labels, layout }: Options) {
	let open = $state(false);
	let mode = $state<PaletteMode>('pages');

	$effect(() => {
		workbench.host.palette = (next = 'pages') => {
			mode = next;
			open = true;
		};
	});

	const scope = $derived(
		workbench.search && workbench.search.tabId === workbench.tabs.active?.id
			? workbench.search
			: undefined
	);

	const commands = (): PaletteItem[] => {
		const mac = /Mac|iPhone|iPad/.test(navigator.platform);
		return workbench.commands
			.available()
			.filter((command) => !command.id.startsWith('tabs.goto.'))
			.map((command) => ({
				value: command.id,
				label: command.title,
				group: command.category ?? labels().view,
				hint: command.keybinding ? chordLabel(command.keybinding, mac) : undefined
			}));
	};
	const pageItems = () =>
		pages.all.map(({ href, label, icon, entry, words = [] }) => ({
			value: href,
			label,
			group: labels().goTo,
			icon,
			keywords: entry ? [entry, ...words] : words
		}));

	// The first things a person can do from the box, then what was opened last, then every page, so
	// typing filters all of it at once.
	const ways = (): PaletteItem[] => [
		{
			value: 'way:pages',
			label: labels().wayPages,
			group: labels().ways,
			hint: chordOf('view.palette')
		},
		{
			value: 'way:commands',
			label: labels().wayCommands,
			group: labels().ways,
			hint: `> ${chordOf('view.commands')}`.trim()
		},
		...(scope
			? [{ value: 'way:find', label: labels().wayFind, group: labels().ways, hint: scope.label }]
			: [])
	];
	const chordOf = (command: string) => {
		const text = workbench.keybindings.shortcutOf(command);
		return text ? chordLabel(text, /Mac|iPhone|iPad/.test(navigator.platform)) : '';
	};
	const recent = (): PaletteItem[] => {
		const here = workbench.tabs.active?.url;
		// Lives only while this runs.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const seen = new Set<string>([here ?? '']);
		return [...workbench.tabs.state.closed, ...workbench.tabs.tabs.toReversed()].flatMap((tab) => {
			if (seen.has(tab.url)) return [];
			seen.add(tab.url);
			return [{ value: tab.url, label: tab.title || tab.url, group: labels().recent }];
		});
	};
	const items = $derived<PaletteItem[]>(
		!open
			? []
			: mode === 'commands'
				? commands()
				: mode === 'layout'
					? layout.items()
					: mode === 'start'
						? [...ways(), ...recent(), ...pageItems()]
						: pageItems()
	);

	/** Everything `CommandPalette` needs except `open`. */
	const props = $derived({
		title: labels().paletteTitle,
		placeholder:
			mode === 'commands'
				? labels().commandsPlaceholder
				: mode === 'layout'
					? labels().layoutPlaceholder
					: labels().palettePlaceholder,
		empty: labels().paletteEmpty,
		scope: mode === 'pages' ? scope : undefined,
		scopeLabels: {
			placeholder: labels().searchIn,
			hint: labels().searchScopeHint,
			clear: labels().searchScopeClear
		},
		items,
		onrun: (value: string) => {
			if (value.startsWith('way:')) {
				const way = value.slice(4);
				// The box stays: the way picked decides what it lists next.
				if (way === 'find') mode = 'pages';
				else mode = way === 'commands' ? 'commands' : 'pages';
				queueMicrotask(() => (open = true));
			} else if (mode === 'layout') layout.run(value);
			else if (mode === 'commands') void workbench.commands.execute(value);
			else pages.open(value);
		}
	});

	return {
		get open() {
			return open;
		},
		set open(next) {
			open = next;
		},
		get scope() {
			return scope;
		},
		get props() {
			return props;
		}
	};
}

export type Palette = ReturnType<typeof createPalette>;
