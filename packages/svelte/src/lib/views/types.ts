import type { Component, Snippet } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';
import type { CalendarLabels, DatePreset, RangeLabels } from '../controls/date-types';
import type { LookupOption, LookupSource } from '../controls/lookup-types';
import type { PictureFileSource, PictureSource } from '../controls/picture-types';
import type { RichTextLabels } from '../controls/rich-text-types';
import type { Option } from '../controls/Select.svelte';
import type { Sort } from './sort-rows';

/** A column of a table of records. */
export type Column<Row> = ColumnBase<Row> &
	({ off?: false; keep?: boolean } | { off: true; keep?: never });

interface ColumnBase<Row> {
	id: string;
	/** Left out where the window does not show this part (`Workbench.shows`). */
	part?: string;
	header: string;
	/** CSS width like `12rem`; a column without one shares the rest. */
	width?: string;
	/** The least it gives way to when the room is short, like `8rem`. Then the table scrolls. */
	minWidth?: string;
	align?: 'start' | 'end';
	/** The first to leave when the room is short, and always hidden on a phone. */
	secondary?: boolean;
	/** Stays when the list is narrow, whole: amounts, dates, states. Other columns leave first, the
	 *  `secondary` ones before the rest. */
	/** Not in view at the start, but in the columns menu: for what only some people need. The person's own
	 *  choice, on or off again, is kept and wins; Reset goes back to this. Not together with `keep`. */
	off?: boolean;
	/** What the column sorts by. Without it the header is not clickable. `true` leaves it to the server:
	 *  with one such column, `load` gets the sort of the whole list and nothing is sorted here. */
	sort?: true | ((row: Row) => string | number);
	cell: Snippet<[Row]>;
	/** A shorter form (a date without its hour) that takes the place of `cell` when the room is short,
	 *  before any column leaves. */
	short?: { width: string; cell: Snippet<[Row]> };
	/** Lets people group the rows by this column: the text that rows of one group share. */
	group?: (row: Row) => string;
	/** Lets people change the value in the table: by a press on the cell, or F2 on its row. */
	edit?: CellEditor<Row>;
}

interface AnyCellEditor<Row> {
	/** The text to start from. Nothing means that this row's cell cannot be changed. */
	value: (row: Row) => string | undefined;
	/** The row with the new text in it, or nothing when the text makes no sense. `option` is what was
	 *  picked in a `choice` or `lookup`. */
	change: (row: Row, text: string, option?: LookupOption) => Row | undefined;
	/** Stores the changed row, and may answer with the row as it was stored. The new value shows at
	 *  once and goes back when this throws. */
	save: (row: Row) => Promise<Row | void> | Row | void;
	/** Why the row refuses a text, like "Between 1 and 40", in place of `labels.edit.invalid`. */
	invalid?: string | ((row: Row, text: string) => string | undefined);
	/** Draws the cell as a field all the time, for lists where every row waits for an answer. */
	open?: boolean;
	/** Shown in an `open` cell without a value. */
	placeholder?: string;
	/** The value is only proposed for this row, so Enter saves it as it stands. */
	proposed?: (row: Row) => boolean;
}

interface TextCell<Row> extends AnyCellEditor<Row> {
	kind?: 'text' | 'number';
}

/** A box that is ticked in the list itself. Its text is `1` or nothing, and `cell` is not drawn. */
interface YesCell<Row> extends AnyCellEditor<Row> {
	kind: 'yes';
}

interface ChoiceCell<Row> extends AnyCellEditor<Row> {
	kind: 'choice';
	items: Option[] | ((row: Row) => Option[]);
	/** Adds a first entry that empties the cell. */
	clearLabel?: string;
}

/** A day, as `YYYY-MM-DD`. */
interface DateCell<Row> extends AnyCellEditor<Row> {
	kind: 'date';
	labels: CalendarLabels;
	min?: string;
	max?: string;
}

interface LookupExtra<Row> {
	label: (typed: string) => string;
	run: (row: Row, typed: string) => void;
}

/** One of too many to load. Its text is the id of what was picked. */
interface LookupCell<Row> extends AnyCellEditor<Row> {
	kind: 'lookup';
	source: LookupSource | ((row: Row) => LookupSource);
	/** A last entry that does something else with what was typed, like making a new record. A function
	 *  answers for each row, with nothing where the row has no such entry. */
	extra?: LookupExtra<Row> | ((row: Row) => LookupExtra<Row> | undefined);
}

/** How a cell is changed in place. */
export type CellEditor<Row> =
	TextCell<Row> | YesCell<Row> | ChoiceCell<Row> | DateCell<Row> | LookupCell<Row>;

/** What an app has to say about a row. */
export interface RowState {
	/** Drawn at the end of the row, an error with its text under the row. Read out when it changes. */
	status?: { kind: 'busy' | 'saved' | 'error' | 'gone'; text: string };
	/** Tints the row. The reason has to stand in the row too: colour alone says nothing. */
	tone?: 'muted' | 'success' | 'warning' | 'danger';
}

export interface RowGroup<Row> {
	id: string;
	/** What its line says. */
	name: string;
	rows: Row[];
	open: boolean;
	/** Missing when more of its rows may be on other pages. */
	count?: number;
}

/** What stands under each other in a table: a group, or rows that belong to none. */
export type RowBlock<Row> = RowGroup<Row> | { id: null; rows: Row[] };

/** Groups that belong to the list, like the products of variants. They stand in the order in which
 *  their first rows come, and one that goes on over a page has its line on both. */
export interface RowGrouping<Row> {
	/** The id of the row's group. `null`: the row belongs to none and stands without a line, where it
	 *  comes among the groups. */
	by: (row: Row) => string | null;
	name?: (row: Row) => string;
	/** Drawn in the group's line in place of its name. May hold buttons and fields. */
	line?: Snippet<[RowGroup<Row>]>;
}

/** What a header offers when columns can be moved and pinned. */
export interface ColumnTools {
	move: (id: string, over: string, side: 'before' | 'after') => void;
	/** The entries of a header's right click menu. */
	actions: (id: string) => { id: string; label: string; run: () => void }[];
}

/** What a list view asks its data source for. */
export interface ListQuery {
	search: string;
	/** Chosen value per filter name; '' means "all". See `manyOf` and `rangeOf` for those that hold
	 *  more than one value. */
	filters: Record<string, string>;
	page: number;
	limit: number;
	/** The most important column first. Only given to lists with a column that has `sort: true`. */
	sort?: Sort[];
}

export interface ListPage<T> {
	items: T[];
	total: number;
	/** What changed since this page was read. An object whose fields are getters, so it stays current. */
	live?: {
		/** Rows that appeared and fit the page. */
		readonly fresh: T[];
		/** Ids of rows that were removed or no longer fit. */
		readonly gone: string[];
		/** Hands over `fresh` and forgets it; the list then shows those rows at its top. */
		take(): T[];
	};
}

interface AnyFilter {
	name: string;
	/** Names the control, like "Status". */
	label: string;
	/** Puts a `choice` in the filter panel instead of the toolbar. The other kinds are always there. */
	more?: boolean;
}

/** One of the items, or several: `active,trial`. */
export interface ChoiceFilter extends AnyFilter {
	kind?: 'choice' | 'many';
	items: { value: string; label: string }[];
}

/** From a day to a day: `2026-01-01..2026-01-31`. */
interface DatesFilter extends AnyFilter {
	kind: 'dates';
	presets?: DatePreset[];
}

/** From a number to a number, where an end can be open: `10..50`, `10..`. */
interface NumbersFilter extends AnyFilter {
	kind: 'numbers';
}

/** On or off: `1`. */
interface YesFilter extends AnyFilter {
	kind: 'yes';
}

/** One of too many to load: a customer, a product. Its value is the id. */
interface LookupFilter extends AnyFilter {
	kind: 'lookup';
	source: LookupSource;
}

/** One way to narrow a list. Its value is a text that stands in the address under `name`. */
export type ListFilter = ChoiceFilter | LookupFilter | DatesFilter | NumbersFilter | YesFilter;

/** The words of the filter panel. */
export interface FilterLabels {
	label: string;
	/** Takes all filters of the panel off. */
	clear: string;
	/** What a choice shows while it is open. */
	any: string;
	/** Names the button that takes one filter off. */
	remove: (filter: string) => string;
	range: RangeLabels;
}

/** What a check found out about a value, shown under its field. */
export interface FieldFinding {
	/** `plain` only says something about the value, such as the address of the chosen customer. */
	tone: 'good' | 'bad' | 'plain';
	text: string;
	/** A value to take instead, on a button. */
	suggestion?: { value: string; label: string };
}

/** One tab of a column of a form. */
export interface PaneTab {
	id: string;
	label: string;
	/** Titles of the field groups that stand in it. */
	groups?: string[];
	content?: Snippet<[values: Record<string, string>]>;
}

export interface FormField<Name extends string = string> {
	name: Name;
	/** Left out where the window does not show this part (`Workbench.shows`). Its value is kept and sent as it was. */
	part?: string;
	label: string;
	/** `richtext` shows formatted text with a toolbar (bold, heading, lists, link); it stores Markdown. */
	type?:
		| 'text'
		| 'email'
		| 'password'
		| 'date'
		| 'select'
		| 'lookup'
		| 'textarea'
		| 'richtext'
		| 'picture'
		| 'color'
		| 'checkboxes'
		/** On or off, kept as `true` or `false`. */
		| 'switch';
	required?: boolean;
	/** Shown but not to be changed, like the address an invite was sent to. */
	readonly?: boolean;
	hint?: string;
	/** What the browser may fill in, like `current-password` or `one-time-code`. */
	autocomplete?: HTMLInputAttributes['autocomplete'];
	/** Gives a `password` a button that shows it, with this name: "Show password". */
	reveal?: string;
	/** The fewest characters of a text field. */
	minlength?: number;
	/** The keyboard a phone shows, like `numeric`. */
	inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'url';
	/** Shown while a `lookup` is empty, like "Search a customer". */
	placeholder?: string;
	/** Options of a `select` or of `checkboxes`. Many boxes are shown as a list that opens. */
	items?: { value: string; label: string }[];
	/** Where a `lookup` finds its choices, for lists too long to load. A function makes them follow
	 *  from another field, like the addresses of the customer that was chosen. */
	source?: LookupSource | ((values: Record<string, string>) => LookupSource);
	/** Where a `picture` finds pictures and puts new ones. Its value is the address of the picture. */
	pictures?: PictureSource | PictureFileSource;
	/** Shows the field only while this holds, like an address for a delivery. Its value stays as it
	 *  is, so `submit` decides what a hidden one means. */
	when?: (values: Record<string, string>) => boolean;
	/** Looks a value up while it is typed, like whether an address is free. It runs a moment after the
	 *  field changed, or one of the fields in `with`. Saving does not wait for it: `submit` decides. */
	check?: {
		with?: string[];
		run: (values: Record<string, string>) => Promise<FieldFinding | undefined>;
	};
	/** A button under the field, for what the field lacks: "New tax type" under the choice of one. */
	action?: { label: string; run: () => void };
	/** What a choice here says about other fields, like the phone of the customer that was picked. It
	 *  fills the empty ones and those the choice before it filled, never what somebody typed. */
	fills?: (value: string) => Record<string, string> | undefined;
	/** Spans both columns. */
	wide?: boolean;
	/** Fields with the same group, one after another, share a card with this heading. */
	group?: string;
}

export interface RecordFact {
	label: string;
	value: string;
	/** The page of what it names, like the customer of an order. */
	href?: string;
}

/** One message of a conversation. */
export interface Said {
	id: string;
	author: string;
	/** When, ready to read. */
	at: string;
	text: string;
	/** Said by our side. */
	own?: boolean;
	/** Said among our own people; the other side never sees it. `lead` says so in words. */
	aside?: boolean;
	/** Not said but done, like hiding it: a quiet line in the middle, `author` before `text`. */
	note?: boolean;
	/** A line above the words, like the stars of a review. */
	lead?: string;
	/** What can still be done with it, like changing an answer. */
	action?: { label: string; run: () => void };
}

export interface RecordAction {
	id: string;
	label: string;
	/** Drawn as a warning, like closing an account. */
	danger?: boolean;
	/** The next step for this record as it stands, like completing a paid order. Drawn at the end of
	 *  the bar, where Save is. Give it to one action at most. */
	primary?: boolean;
	/** Drawn as this icon like the tools of a list, with the label in its tooltip. For what people know
	 *  by its icon: opening the page elsewhere, showing, hiding. */
	icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
	/** Asks this first; the action runs only after a yes. */
	confirm?: string;
	run: () => void | Promise<void>;
	/** Always in the "..." menu, however much room there is. */
	menu?: boolean;
	/** The button opens a menu of these instead of running, like for how long to put something off. */
	choices?: { id: string; label: string; run: () => void | Promise<void> }[];
}

/** A row that was moved to another place in the list. */
export interface RowMove {
	id: string;
	/** Its place in the whole list, from 0, counted without the row itself. */
	index: number;
}

export type { RowAction } from '../controls/row-action';

export interface FormLabels {
	save: string;
	saving: string;
	saved: string;
	cancel: string;
	/** A second save that keeps the tab open, beside Save that closes it. Without it the bar has one save. */
	apply?: string;
	/** Beside Save in the shell's bar while there are unsaved changes. */
	unsaved?: string;
	/** The "no" of the question asked before changes are thrown away. Without it Discard asks nothing. */
	keep?: string;
	/** Words for a field that changed elsewhere while its owner had typed in it. Without them the typed text
	 *  still wins, and nothing says that something changed. */
	elsewhere?: { note: (field: string) => string; keep: string; take: string };
	/** Words of the calendar button of `date` fields. Giving them shows the day in the language of the page,
	 *  not the browser's own box. */
	calendar?: CalendarLabels;
	/** Names of the formatting buttons of `richtext` fields. */
	richText?: RichTextLabels;
	/** Giving these turns on local drafts: unsaved values are offered again after a reload. */
	draft?: {
		/** "You have changes here that were not saved." */
		found: string;
		restore: string;
		discard: string;
	};
}

/** The words of the quick look at the right edge of a list. */
export interface QuickLabels {
	title: string;
	previous: string;
	next: string;
	openInTab: string;
	close: string;
	/** Names the handle that sets its width. */
	resize: string;
}

/** The words of the saved-views menu. */
export interface SavedViewLabels {
	label: string;
	none: string;
	name: string;
	save: string;
	remove: (name: string) => string;
}

/** Every word a list shows, so each app passes its own translations. */
export interface ListLabels {
	/** Words of a live list: the line that says rows came in, and the sign on a removed row. */
	live?: { fresh: (count: number) => string; show: string; gone: string };
	search: string;
	/** Names the "..." menu of the header, which holds the reload. */
	more?: string;
	/** The reload entry of that menu. Left out, it is not shown. */
	refresh?: string;
	/** Saves the rows in view as a spreadsheet file. Left out, the button is not shown. */
	export?: string;
	/** The column chooser. Left out, the button is not shown. */
	columns?: {
		label: string;
		reset: string;
		/** Lets people move and pin columns. Left out, the columns stay where they are. */
		arrange?: { pin: string; unpin: string; earlier: string; later: string; hide: string };
	};
	/** Needed for filters in the panel. */
	filters?: FilterLabels;
	/** Saved views of the search, filters and sort. Left out, the menu is not shown. */
	views?: SavedViewLabels;
	/** The tooltip of headers that sort, like "Hold Shift to sort by more columns". */
	sortHint?: string;
	/** Needed for columns with `group`: names the menu, and its choice of no groups. */
	group?: { label: string; none: string };
	/** Names the menu that holds the `rowActions` of a card on a phone. */
	rowActions?: string;
	/** Needed for columns with `edit`. */
	edit?: {
		/** The tooltip of such a cell, like "Click or press F2 to edit". */
		hint: string;
		/** The text that was typed makes no sense. */
		invalid: string;
		/** The server did not take it, and `failedWith` had no better text. */
		failed: string;
	};
	table: string;
	empty: string;
	failed: string;
	/** A better text for one kind of failure, or nothing to keep `failed`. */
	failedWith?: (error: unknown) => string | undefined;
	pagination: string;
	previous: string;
	next: string;
	summary: (from: number, to: number, total: number) => string;
	/** Names the rows-per-page choice (25, 50, 100). Left out, the choice is not shown. */
	perPage?: string;
	/** Only for lists that show a pressed row in a quick look. */
	quick?: QuickLabels;
	/** Only for lists with bulk actions. */
	bulk?: {
		/** "3 selected" */
		selected: (count: number) => string;
		clear: string;
		selectAll: string;
		/** The "no" of a bulk confirmation. */
		cancel: string;
		undo: string;
		undoFailed: string;
	};
}

/** Something done to the ticked rows of a list. */
export interface BulkAction {
	id: string;
	label: string;
	/** Offers the action at the end of the row that is pointed at too, for that row alone. */
	icon?: Component<{ class?: string }>;
	danger?: boolean;
	/** Stays a button when the row is pointed at (only three show, the rest are in "..."). */
	primary?: boolean;
	/** Asks first, stating what will happen. Required for anything irreversible. */
	confirm?: (count: number) => string;
	run: (ids: string[]) => void | Promise<void>;
	/** Makes the action reversible: it then runs without asking and offers Undo for 10 seconds. */
	undo?: {
		/** "3 products archived" */
		done: (count: number) => string;
		run: (ids: string[]) => void | Promise<void>;
	};
}

/** The one main action of a list. With `choices` it is a menu, as "New" is for things of several kinds. */
export interface ListPrimary {
	label: string;
	/** Where it opens, in a tab. */
	href?: string;
	choices?: { value: string; label: string }[];
	/** The kind picked from `choices`. */
	onchoose?: (value: string) => unknown;
}
