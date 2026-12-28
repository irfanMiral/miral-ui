import {
	MaximizeIcon,
	MenuIcon,
	PanelBottomIcon,
	PanelLeftIcon,
	PanelRightIcon,
	PanelTopIcon,
	Rows3Icon,
	TextAlignCenterIcon,
	TextAlignEndIcon,
	TextAlignJustifyIcon,
	TextAlignStartIcon,
	Undo2Icon
} from '@lucide/svelte';
import FocusIcon from '@lucide/svelte/icons/focus';
import LayoutPanelLeftIcon from '@lucide/svelte/icons/layout-panel-left';
import ColumnsIcon from '@lucide/svelte/icons/columns-2';
import type { PaletteItem, MenuAction, ShellLabels } from './types';
import type { LayoutPrefs } from './layout-prefs.svelte';

interface Options {
	prefs: LayoutPrefs;
	labels: ShellLabels;
	panelOpen: boolean;
	sidebarOpen: boolean;
	/** The app's own density choice, when it has one. */
	density?: Extract<MenuAction, { choices: unknown }>;
	/** The shortcut of a command, written for people. */
	chord?: (command: string) => string | undefined;
}

/** The choices of "customise layout", as the quick panel lists them: the parts of the window with an
 *  eye, then groups of choices with a tick on the one in force, like the VS Code panel of the same name. */
export function layoutItems({
	prefs,
	labels,
	panelOpen,
	sidebarOpen,
	density,
	chord = () => undefined
}: Options): PaletteItem[] {
	const part = (
		value: string,
		label: string,
		icon: PaletteItem['icon'],
		on: boolean,
		command?: string
	): PaletteItem => ({
		value: `layout:${value}`,
		label,
		group: labels.layoutVisibility,
		icon,
		hint: command ? chord(command) : undefined,
		mark: on ? 'eye' : 'eye-off'
	});
	const choice = (
		group: string,
		value: string,
		label: string,
		icon: PaletteItem['icon'],
		on: boolean
	): PaletteItem => ({
		value: `layout:${value}`,
		label,
		group,
		icon,
		mark: on ? 'check' : undefined
	});
	return [
		part('menu', labels.layoutMenu, PanelTopIcon, prefs.menu),
		part('rail', labels.layoutActivity, LayoutPanelLeftIcon, prefs.rail),
		part('sidebar', labels.layoutSidebar, PanelLeftIcon, sidebarOpen, 'view.sidebar'),
		part('panel', labels.layoutPanel, PanelBottomIcon, panelOpen, 'view.panel'),
		part('status', labels.layoutStatus, MenuIcon, prefs.status),
		choice(
			labels.layoutSideGroup,
			'side:left',
			labels.layoutSideLeft,
			PanelLeftIcon,
			!prefs.sidebarRight
		),
		choice(
			labels.layoutSideGroup,
			'side:right',
			labels.layoutSideRight,
			PanelRightIcon,
			prefs.sidebarRight
		),
		...(
			[
				['left', labels.layoutAlignLeft, TextAlignStartIcon],
				['right', labels.layoutAlignRight, TextAlignEndIcon],
				['center', labels.layoutAlignCenter, TextAlignCenterIcon],
				['justify', labels.layoutAlignJustify, TextAlignJustifyIcon]
			] as const
		).map(([value, label, icon]) =>
			choice(labels.layoutAlignGroup, `align:${value}`, label, icon, prefs.panelAlign === value)
		),
		...(density?.choices.map((one) =>
			choice(
				labels.layoutDensity,
				`density:${one.value}`,
				one.label,
				Rows3Icon,
				one.value === density.value
			)
		) ?? []),
		{
			value: 'layout:fullscreen',
			label: labels.fullScreen,
			group: labels.layoutModes,
			icon: MaximizeIcon,
			hint: chord('view.fullScreen'),
			mark: document.fullscreenElement ? 'eye' : 'eye-off'
		},
		{
			value: 'layout:zen',
			label: labels.layoutZen,
			group: labels.layoutModes,
			icon: FocusIcon,
			mark: prefs.zen ? 'eye' : 'eye-off'
		},
		{
			value: 'layout:centered',
			label: labels.layoutCentered,
			group: labels.layoutModes,
			icon: ColumnsIcon,
			mark: prefs.centered ? 'eye' : 'eye-off'
		},
		{ value: 'layout:reset', label: labels.layoutReset, group: labels.layoutModes, icon: Undo2Icon }
	];
}
