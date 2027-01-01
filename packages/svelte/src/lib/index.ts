// The public surface. What is not listed here is internal and can change without notice.

// Theme
export { brandStyle, normalizeHex, type Brand } from './theme/brand';
export {
	DENSITY,
	FONT,
	LANGUAGE,
	TEXT_SIZE,
	THEME,
	asDensity,
	asFont,
	asTextSize,
	densityFor,
	asTheme,
	readPreference,
	savePreference
} from './storage/preferences';
export { deviceStorage, PERSON } from './storage/person';
export {
	newerPreferences,
	onSettings,
	personalStorage,
	type SaveSettings,
	type Settings
} from './storage/settings';
export { appearance } from './storage/appearance.svelte';

// Parts that only show something
export { default as Badge } from './components/Badge.svelte';
export { default as BarList } from './components/BarList.svelte';
export { default as Card } from './components/Card.svelte';
export { default as Chart, type ChartSeries } from './components/Chart.svelte';
export { default as Empty } from './components/Empty.svelte';
export { default as DefList } from './components/DefList.svelte';
export { default as IconButton } from './components/IconButton.svelte';
export { default as Section } from './components/Section.svelte';
export { default as Split } from './components/Split.svelte';
export { default as Stack } from './components/Stack.svelte';
export { default as Fields } from './components/Fields.svelte';
export { default as Inline } from './components/Inline.svelte';
export { default as List } from './components/List.svelte';
export { default as Text } from './components/Text.svelte';
export { default as Message } from './components/Message.svelte';
export { default as Columns } from './components/Columns.svelte';
export { default as CodeBlock } from './components/CodeBlock.svelte';
export { default as PictureGrid, type Picture } from './components/PictureGrid.svelte';
export { default as PrintSheet, type Paper } from './views/PrintSheet.svelte';
export { default as QrCode } from './components/QrCode.svelte';
export { default as QrGrid, type QrCard } from './components/QrGrid.svelte';
export { default as Spinner } from './components/Spinner.svelte';
export { default as StatGrid } from './components/StatGrid.svelte';

// Controls
export { default as Avatar } from './controls/Avatar.svelte';
export { default as Button } from './controls/Button.svelte';
export { default as Checkbox } from './controls/Checkbox.svelte';
export { default as Combobox } from './controls/Combobox.svelte';
export { default as ConfirmDialog } from './controls/ConfirmDialog.svelte';
export { default as DateInput } from './controls/DateInput.svelte';
export { default as DatePicker } from './controls/DatePicker.svelte';
export { default as DateRangePicker } from './controls/DateRangePicker.svelte';
export type { CalendarLabels, DatePreset, RangeLabels } from './controls/date-types';
export { default as Dialog } from './controls/Dialog.svelte';
export { default as Drawer } from './controls/Drawer.svelte';
export { default as Field } from './controls/Field.svelte';
export { default as FileManager } from './controls/FileManager.svelte';
export { default as FilePicker } from './controls/FilePicker.svelte';
export { default as Input } from './controls/Input.svelte';
export { default as LineGrid, snapshot, type LineColumn } from './controls/LineGrid.svelte';
export { default as Menu } from './controls/Menu.svelte';
export { default as NumberInput } from './controls/NumberInput.svelte';
export { default as ColorInput } from './controls/ColorInput.svelte';
export { default as PictureAdd } from './controls/PictureAdd.svelte';
export { default as PictureInput } from './controls/PictureInput.svelte';
export { default as Pagination } from './controls/Pagination.svelte';
export { default as Popover } from './controls/Popover.svelte';
export { default as Progress } from './controls/Progress.svelte';
export { default as RadioGroup } from './controls/RadioGroup.svelte';
export { default as SegmentedControl } from './controls/SegmentedControl.svelte';
export { default as MultiSelect } from './controls/MultiSelect.svelte';
export type { ChoiceGroup } from './controls/MultiSelect.svelte';
export { default as LockDialog } from './controls/LockDialog.svelte';
export { default as PasswordInput } from './controls/PasswordInput.svelte';
export { default as Lookup } from './controls/Lookup.svelte';
export type { LookupOption, LookupSource } from './controls/lookup-types';
export type {
	PictureFileSource,
	PictureAddLabels,
	PictureLabels,
	PictureOption,
	PictureSource
} from './controls/picture-types';
export type {
	BinQuery,
	FileBin,
	FileItem,
	FileKind,
	FileLabels,
	FilePage,
	FileQuery,
	FileRoom,
	FileSort,
	FileSource,
	FolderNode
} from './controls/file-types';
export { default as Select, type Option } from './controls/Select.svelte';
export { default as Switch } from './controls/Switch.svelte';
export { default as Table, type TableColumn } from './controls/Table.svelte';
export { default as Tabs } from './controls/Tabs.svelte';
export { default as HeadTools } from './views/HeadTools.svelte';
export { default as Panes } from './views/Panes.svelte';
export type { RichTextEditor, RichTextLabels } from './controls/rich-text-types';
export { default as Textarea } from './controls/Textarea.svelte';
export { default as Tooltip } from './controls/Tooltip.svelte';
export { default as Tree } from './controls/Tree.svelte';
export type { TreeAction, TreeNode } from './controls/tree-types';
export { applyMove, type TreeMove } from './utils/tree-moves';
export { FieldDescription, FieldError, FieldLabel } from '@ui-sdk/svelte/field';
export { confirm } from '@ui-sdk/svelte/alert-dialog';
export { toast } from '@ui-sdk/svelte/toast';
export { default as Toaster } from './shell/Toaster.svelte';

// Whole pages
export { default as EntryView } from './views/EntryView.svelte';
export { default as StatusView } from './views/StatusView.svelte';
export { default as FormView } from './views/FormView.svelte';
export { useTabForm } from './views/use-tab-form.svelte';
export { default as HubView } from './views/HubView.svelte';
export { default as ListView } from './views/ListView.svelte';
export { default as PageView } from './views/PageView.svelte';
export { default as StageView } from './views/StageView.svelte';
export { default as RecordLoading } from './views/RecordLoading.svelte';
export { default as RecordView } from './views/RecordView.svelte';
export { default as Messages } from './views/Messages.svelte';
export { default as Composer } from './views/Composer.svelte';
export { default as TreePane } from './views/TreePane.svelte';
export { listUrl, localPage, pageNumber } from './views/list-query';
export { manyOf, rangeOf } from './views/filter-values';
export { filtersOf, formFieldsOf } from './views/entity-fields';
export type {
	BulkAction,
	CellEditor,
	Column,
	FilterLabels,
	FieldFinding,
	FormField,
	PaneTab,
	FormLabels,
	ListFilter,
	ListLabels,
	ListPage,
	ListPrimary,
	ListQuery,
	RecordAction,
	RecordFact,
	RowAction,
	RowGroup,
	RowGrouping,
	RowMove,
	RowState,
	Said
} from './views/types';
export type { HubArea } from './utils/hub-search';
export type { Sort } from './views/sort-rows';

// The workbench: an app of modules, tabs, commands and menus
export { default as EntryFrame } from './shell/EntryFrame.svelte';
export { default as WorkbenchApp } from './shell/WorkbenchApp.svelte';
export { default as FeedPanel, type FeedAction, type FeedRow } from './shell/FeedPanel.svelte';
export { default as PanelList, type PanelGroup, type PanelItem } from './shell/PanelList.svelte';
export { default as TalkList, type TalkRow } from './shell/TalkList.svelte';
export { default as TalkPane } from './shell/TalkPane.svelte';
export { default as PanelTree } from './shell/PanelTree.svelte';
export { registerCoreCommands, type CoreLabels } from './shell/core-commands';
export { coreLabels, messagesFrom, type ShellMessages } from './shell/shell-labels';
export type {
	AppLanguage,
	AppMessages,
	AppRouter,
	AppSession,
	LookMessages
} from './shell/app-types';
export type { MenuAction, NavChild, NavGroup, NavItem, ShellModule } from './shell/types';
export type { DockEntry } from './kernel/dock-state.svelte';
export {
	Workbench,
	defineModule,
	getWorkbench,
	setWorkbench,
	type Host,
	type Module
} from './kernel/workbench.svelte';
export { getChanges } from './kernel/view-host';
export {
	type Gate,
	type Health,
	type ModuleStatus,
	type Requires
} from './kernel/supervisor.svelte';
export {
	ViewRegistry,
	type ResolvedView,
	type ViewDefinition,
	type ViewProps
} from './kernel/views';
export type { Command } from './kernel/commands';
export type { ContextValue } from './kernel/context';
export type { ContextTarget } from './kernel/context-menu';
export type { MenuDefinition, MenuEntry } from './kernel/menus';
export type { Notice, NoticeKind } from './kernel/panel-state.svelte';
export type { PanelDefinition } from './kernel/panels';

// Records described once: lists, forms, exports and commands follow from it
export {
	EntityRegistry,
	defineEntity,
	fieldLabelKey,
	listFieldsOf,
	toCsv,
	type CommandDef,
	type EntityDef,
	type FieldDef,
	type FieldType
} from './kernel/entities';
export {
	ActionRunner,
	type ActionDef,
	type ActionPorts,
	type AuditRecord,
	type ConfirmLevel,
	type Outcome,
	type Surface
} from './kernel/actions';

// Calendar days and periods, for date pickers and reports
export {
	addDays,
	dayCount,
	daysOf,
	periodsOf,
	previousRange,
	type Day,
	type DayRange,
	type PeriodName
} from './utils/days';

// Dates and times in the zone the person chose
export {
	dayInZone,
	deviceZone,
	formatDate,
	formatDateTime,
	formatTime,
	isZoneChosen,
	setTimeZone,
	timeZone,
	zoneNames,
	zonedDayToUtc
} from './kernel/time.svelte';

// How a person left the window, for a server that draws it
export { savedWindow, type SavedWindow } from './storage/window';
