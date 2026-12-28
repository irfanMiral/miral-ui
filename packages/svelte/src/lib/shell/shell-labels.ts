import type { AppMessages } from './app-types';
import type { CoreLabels } from './core-commands';
import type { EditLabels } from './core-edit-commands';
import type { ShellLabels } from './types';

/**
 * The shell's texts live once, in `messages/{locale}.json` of this package. An app compiles them with
 * its own Paraglide and passes its `m`, or uses `messagesFrom`. This turns them into the labels the
 * shell and the core commands take, so no app repeats a hundred lines of wiring.
 */
type Message = () => string;
export type ShellMessages = Record<
	| 'app_name'
	| 'tabs'
	| 'cmd_view'
	| 'tab_new'
	| 'tab_close'
	| 'tab_reopen'
	| 'cmd_tab_next'
	| 'cmd_tab_previous'
	| 'tab_pin'
	| 'cmd_palette'
	| 'cmd_commands'
	| 'toggle_sidebar'
	| 'cmd_toggle_panel'
	| 'cmd_terminal'
	| 'cmd_toggle_side'
	| 'notifications'
	| 'notifications_empty'
	| 'notifications_clear'
	| 'panel_problems'
	| 'panel_problems_empty'
	| 'panel_output'
	| 'panel_output_empty'
	| 'ctx_open'
	| 'ctx_open_side'
	| 'ctx_open_background'
	| 'ctx_copy_link'
	| 'tab_split_right'
	| 'tab_split_down'
	| 'tab_move_group'
	| 'cmd_focus_group'
	| 'tab_join_groups'
	| 'menu_view'
	| 'menu_window'
	| 'shell_account'
	| 'shell_menubar'
	| 'shell_status'
	| 'nav_modules'
	| 'nav_more'
	| 'nav_label'
	| 'filter_pages'
	| 'status_open_tabs'
	| 'layout_title'
	| 'layout_visibility'
	| 'layout_menu'
	| 'layout_activity'
	| 'layout_status'
	| 'manage'
	| 'layout_reset'
	| 'side_title'
	| 'nav_back'
	| 'nav_forward'
	| 'action_refresh'
	| 'drawer_sidebar'
	| 'palette_title'
	| 'palette_placeholder'
	| 'palette_commands_placeholder'
	| 'palette_empty'
	| 'search_scope_hint'
	| 'search_scope_clear'
	| 'palette_go_to'
	| 'menu_go'
	| 'close'
	| 'view_load_failed'
	| 'module_health'
	| 'view_crashed'
	| 'view_retry'
	| 'unsaved_title'
	| 'unsaved_body'
	| 'discard'
	| 'keep_editing'
	| 'context_menu'
	| 'panel_label'
	| 'panel_close'
	| 'panel_maximise'
	| 'panel_restore'
	| 'panel_resize'
	| 'panel_filter'
	| 'section_collapse'
	| 'menu_file'
	| 'menu_edit'
	| 'menu_run'
	| 'menu_terminal'
	| 'menu_help'
	| 'cmd_save'
	| 'cmd_save_all'
	| 'cmd_print'
	| 'cmd_undo'
	| 'cmd_redo'
	| 'cmd_cut'
	| 'cmd_copy'
	| 'cmd_paste'
	| 'cmd_select_all'
	| 'cmd_find'
	| 'cmd_go_page'
	| 'cmd_recent'
	| 'cmd_zoom_in'
	| 'cmd_zoom_out'
	| 'cmd_zoom_reset'
	| 'cmd_fullscreen'
	| 'cmd_shortcuts'
	| 'palette_ways'
	| 'palette_recent'
	| 'palette_way_pages'
	| 'palette_way_commands'
	| 'palette_way_find'
	| 'layout_parts'
	| 'layout_sidebar'
	| 'layout_panel'
	| 'layout_side_group'
	| 'layout_side_left'
	| 'layout_side_right'
	| 'layout_align_group'
	| 'layout_align_left'
	| 'layout_align_right'
	| 'layout_align_center'
	| 'layout_align_justify'
	| 'layout_modes'
	| 'page_tools'
	| 'layout_zen'
	| 'layout_centered'
	| 'layout_density'
	| 'palette_layout_placeholder'
	| 'tab_all'
	| 'tab_close_others'
	| 'tab_close_all'
	| 'tab_close_right'
	| 'tab_unpin'
	| 'tab_keep_open'
	| 'tab_preview'
	| 'tab_move_left'
	| 'tab_move_right'
	| 'tab_untitled'
	| 'tab_unsaved',
	Message
> &
	Record<'tab_drop_here' | 'tab_resize_groups', Message> & {
		search_in: (params: { where: string }) => string;
	};

/** Makes messages from plain words, for an app that does not use Paraglide. */
export function messagesFrom(words: Record<string, string>): AppMessages {
	const message =
		(text: string) =>
		(values: Record<string, string> = {}) =>
			text.replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? '');
	return Object.fromEntries(
		Object.entries(words).map(([key, text]) => [key, message(text)])
	) as unknown as AppMessages;
}

/** The texts of the core commands (tabs, palette, panel, context menu). */
export function coreLabels(m: ShellMessages): CoreLabels {
	return {
		...editLabels(m),
		tabs: m.tabs(),
		view: m.cmd_view(),
		newTab: m.tab_new(),
		closeTab: m.tab_close(),
		reopenTab: m.tab_reopen(),
		nextTab: m.cmd_tab_next(),
		previousTab: m.cmd_tab_previous(),
		pinTab: m.tab_pin(),
		palette: m.cmd_palette(),
		commandPalette: m.cmd_commands(),
		toggleSidebar: m.toggle_sidebar(),
		togglePanel: m.cmd_toggle_panel(),
		terminal: m.cmd_terminal(),
		notifications: m.notifications(),
		notificationsEmpty: m.notifications_empty(),
		problems: m.panel_problems(),
		problemsEmpty: m.panel_problems_empty(),
		output: m.panel_output(),
		outputEmpty: m.panel_output_empty(),
		notificationsClear: m.notifications_clear(),
		open: m.ctx_open(),
		openToSide: m.ctx_open_side(),
		openInBackground: m.ctx_open_background(),
		copyLink: m.ctx_copy_link(),
		splitRight: m.tab_split_right(),
		splitDown: m.tab_split_down(),
		moveGroup: m.tab_move_group(),
		focusGroup: m.cmd_focus_group(),
		joinGroups: m.tab_join_groups(),
		menuGo: m.menu_go(),
		menuView: m.menu_view(),
		menuFile: m.menu_file(),
		menuEdit: m.menu_edit(),
		menuRun: m.menu_run(),
		menuTerminal: m.menu_terminal(),
		menuHelp: m.menu_help()
	};
}

/** The labels of the whole shell: bars, panels, dialogs and the tab strip. */
export function shellLabels(m: ShellMessages): ShellLabels {
	return {
		appName: m.app_name(),
		account: m.shell_account(),
		menubar: m.shell_menubar(),
		status: m.shell_status(),
		modules: m.nav_modules(),
		moreModules: m.nav_more(),
		nav: m.nav_label(),
		filterPages: m.filter_pages(),
		toggleSidebar: m.toggle_sidebar(),
		togglePanel: m.cmd_toggle_panel(),
		toggleSide: m.cmd_toggle_side(),
		openTabs: m.status_open_tabs(),
		layoutTitle: m.layout_title(),
		layoutVisibility: m.layout_visibility(),
		layoutMenu: m.layout_menu(),
		layoutActivity: m.layout_activity(),
		layoutStatus: m.layout_status(),
		manage: m.manage(),
		commandPalette: m.cmd_commands(),
		layoutReset: m.layout_reset(),
		layoutParts: m.layout_parts(),
		layoutSidebar: m.layout_sidebar(),
		layoutPanel: m.layout_panel(),
		layoutZen: m.layout_zen(),
		layoutCentered: m.layout_centered(),
		layoutDensity: m.layout_density(),
		layoutSideGroup: m.layout_side_group(),
		layoutSideLeft: m.layout_side_left(),
		layoutSideRight: m.layout_side_right(),
		layoutAlignGroup: m.layout_align_group(),
		layoutAlignLeft: m.layout_align_left(),
		layoutAlignRight: m.layout_align_right(),
		layoutAlignCenter: m.layout_align_center(),
		layoutAlignJustify: m.layout_align_justify(),
		layoutModes: m.layout_modes(),
		pageTools: m.page_tools(),
		layoutPlaceholder: m.palette_layout_placeholder(),
		fullScreen: m.cmd_fullscreen(),
		ways: m.palette_ways(),
		recent: m.palette_recent(),
		wayPages: m.palette_way_pages(),
		wayCommands: m.palette_way_commands(),
		wayFind: m.palette_way_find(),
		sideTitle: m.side_title(),
		back: m.nav_back(),
		forward: m.nav_forward(),
		refresh: m.action_refresh(),
		drawerSidebar: m.drawer_sidebar(),
		paletteTitle: m.palette_title(),
		palettePlaceholder: m.palette_placeholder(),
		commandsPlaceholder: m.palette_commands_placeholder(),
		paletteEmpty: m.palette_empty(),
		searchIn: (where) => m.search_in({ where }),
		searchScopeHint: m.search_scope_hint(),
		searchScopeClear: m.search_scope_clear(),
		goTo: m.palette_go_to(),
		view: m.cmd_view(),
		close: m.close(),
		viewLoadFailed: m.view_load_failed(),
		viewCrashed: m.view_crashed(),
		viewRetry: m.view_retry(),
		unsavedTitle: m.unsaved_title(),
		unsavedBody: m.unsaved_body(),
		discard: m.discard(),
		keepEditing: m.keep_editing(),
		contextMenu: m.context_menu(),
		panels: m.panel_label(),
		closePanel: m.panel_close(),
		maximisePanel: m.panel_maximise(),
		restorePanel: m.panel_restore(),
		resizePanel: m.panel_resize(),
		filterPanel: m.panel_filter(),
		collapseAll: m.section_collapse(),
		notifications: m.notifications(),
		moduleHealth: m.module_health(),
		tabs: {
			tabs: m.tabs(),
			newTab: m.tab_new(),
			allTabs: m.tab_all(),
			close: m.tab_close(),
			closeOthers: m.tab_close_others(),
			closeAll: m.tab_close_all(),
			closeToRight: m.tab_close_right(),
			pin: m.tab_pin(),
			unpin: m.tab_unpin(),
			keepOpen: m.tab_keep_open(),
			preview: m.tab_preview(),
			moveLeft: m.tab_move_left(),
			moveRight: m.tab_move_right(),
			reopen: m.tab_reopen(),
			untitled: m.tab_untitled(),
			unsaved: m.tab_unsaved(),
			splitRight: m.tab_split_right(),
			splitDown: m.tab_split_down(),
			moveGroup: m.tab_move_group(),
			joinGroups: m.tab_join_groups(),
			dropHere: m.tab_drop_here(),
			resizeGroups: m.tab_resize_groups()
		}
	};
}

/** The texts of the file, edit, go and view commands that act on the page. */
export function editLabels(m: ShellMessages): EditLabels {
	return {
		save: m.cmd_save(),
		saveAll: m.cmd_save_all(),
		print: m.cmd_print(),
		discard: m.discard(),
		undo: m.cmd_undo(),
		redo: m.cmd_redo(),
		cut: m.cmd_cut(),
		copy: m.cmd_copy(),
		paste: m.cmd_paste(),
		selectAll: m.cmd_select_all(),
		find: m.cmd_find(),
		back: m.nav_back(),
		forward: m.nav_forward(),
		goToPage: m.cmd_go_page(),
		recent: m.cmd_recent(),
		zoomIn: m.cmd_zoom_in(),
		zoomOut: m.cmd_zoom_out(),
		zoomReset: m.cmd_zoom_reset(),
		fullScreen: m.cmd_fullscreen(),
		shortcuts: m.cmd_shortcuts(),
		layout: m.layout_title(),
		problems: m.panel_problems(),
		output: m.panel_output(),
		file: m.menu_file(),
		edit: m.menu_edit(),
		go: m.menu_go(),
		view: m.cmd_view(),
		menuHelp: m.menu_help()
	};
}
