import { baseKeymap, chainCommands, setBlockType, toggleMark } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { inputRules, textblockTypeInputRule, wrappingInputRule } from 'prosemirror-inputrules';
import { keymap } from 'prosemirror-keymap';
import { Slice, type Node, type NodeType } from 'prosemirror-model';
import { liftListItem, splitListItem, wrapInList } from 'prosemirror-schema-list';
import { EditorState, type Command } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { readMarkdown, safeAddress, schema, writeMarkdown } from './rich-markdown';

const { nodes, marks } = schema;

export type Tool = 'bold' | 'italic' | 'heading' | 'bullets' | 'numbers' | 'link';

/** The list closest around the caret. */
function listAround(state: EditorState): { type: NodeType; pos: number } | undefined {
	const { $from } = state.selection;
	for (let depth = $from.depth; depth > 0; depth--) {
		const { type } = $from.node(depth);
		if (type === nodes.bullet_list || type === nodes.ordered_list) {
			return { type, pos: $from.before(depth) };
		}
	}
	return undefined;
}

const toggleList =
	(type: NodeType): Command =>
	(state, dispatch, view) => {
		const list = listAround(state);
		if (list?.type === type) return liftListItem(nodes.list_item)(state, dispatch, view);
		if (list) {
			dispatch?.(state.tr.setNodeMarkup(list.pos, type));
			return true;
		}
		return wrapInList(type)(state, dispatch, view);
	};

const isHeading = (state: EditorState) => state.selection.$from.parent.type === nodes.heading;

const lineBreak: Command = (state, dispatch) => {
	dispatch?.(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());
	return true;
};

const commands: Record<Exclude<Tool, 'link'>, Command> = {
	bold: toggleMark(marks.strong),
	italic: toggleMark(marks.em),
	heading: (state, dispatch, view) =>
		setBlockType(isHeading(state) ? nodes.paragraph : nodes.heading)(state, dispatch, view),
	bullets: toggleList(nodes.bullet_list),
	numbers: toggleList(nodes.ordered_list)
};

function activeTools(state: EditorState): Tool[] {
	const { from, to, empty, $from } = state.selection;
	const has = (name: 'strong' | 'em' | 'link') =>
		empty
			? Boolean(marks[name].isInSet(state.storedMarks ?? $from.marks()))
			: state.doc.rangeHasMark(from, to, marks[name]);
	const list = listAround(state)?.type;
	const on: Record<Tool, boolean> = {
		bold: has('strong'),
		italic: has('em'),
		link: has('link'),
		heading: isHeading(state),
		bullets: list === nodes.bullet_list,
		numbers: list === nodes.ordered_list
	};
	return (Object.keys(on) as Tool[]).filter((tool) => on[tool]);
}

/** The whole link the caret stands in, or the selection. */
function linkRange(state: EditorState): { from: number; to: number; href: string } {
	const { from, to, $from } = state.selection;
	const at = $from.parent.childAfter($from.parentOffset);
	const before = $from.parent.childBefore($from.parentOffset);
	const found = [at, before].find((one) => one.node && marks.link.isInSet(one.node.marks));
	const mark = found?.node && marks.link.isInSet(found.node.marks);
	if (!found?.node || !mark) return { from, to, href: '' };
	const start = $from.start() + found.offset;
	return {
		from: Math.min(from, start),
		to: Math.max(to, start + found.node.nodeSize),
		href: String(mark.attrs.href)
	};
}

interface Options {
	label: string;
	value: string;
	onchange: (value: string) => void;
	/** Called after every step with the tools that hold where the caret is. */
	onactive: (tools: Tool[]) => void;
	/** Ctrl+K. */
	onlink: () => void;
}

export function createRichEditor(host: HTMLElement, options: Options) {
	// The text as it came in. Going back to it gives the very same words, so the form is clean again.
	let source: { text: string; doc: Node } = {
		text: options.value,
		doc: readMarkdown(options.value)
	};
	let current = options.value;

	const plugins = [
		inputRules({
			rules: [
				wrappingInputRule(/^\s*[-*]\s$/, nodes.bullet_list),
				wrappingInputRule(/^(\d{1,2})\.\s$/, nodes.ordered_list, (m) => ({ order: Number(m[1]) })),
				wrappingInputRule(/^\s*>\s$/, nodes.blockquote),
				textblockTypeInputRule(/^(#{1,6})\s$/, nodes.heading, (m) => ({ level: m[1].length }))
			]
		}),
		keymap({
			'Mod-b': commands.bold,
			'Mod-i': commands.italic,
			'Mod-k': () => {
				options.onlink();
				return true;
			},
			'Mod-z': undo,
			'Mod-y': redo,
			'Mod-Shift-z': redo,
			'Shift-Enter': lineBreak,
			Enter: chainCommands(splitListItem(nodes.list_item), baseKeymap.Enter),
			// The form sends itself with this one.
			'Mod-Enter': () => false
		}),
		keymap(baseKeymap),
		history()
	];

	const view = new EditorView(host, {
		state: EditorState.create({ doc: source.doc, plugins }),
		attributes: {
			class: 'miral-richtext-area',
			role: 'textbox',
			'aria-multiline': 'true',
			'aria-label': options.label
		},
		editable: () => !host.closest('fieldset:disabled'),
		clipboardTextParser: (text) => Slice.maxOpen(readMarkdown(text).content),
		dispatchTransaction(tr) {
			view.updateState(view.state.apply(tr));
			options.onactive(activeTools(view.state));
			if (!tr.docChanged) return;
			current = tr.doc.eq(source.doc) ? source.text : writeMarkdown(tr.doc);
			options.onchange(current);
		}
	});

	return {
		run(tool: Exclude<Tool, 'link'>) {
			commands[tool](view.state, view.dispatch, view);
			view.focus();
		},
		/** Shows a text that came from outside, like the saved one after giving up changes. */
		show(text: string) {
			if (text === current) return;
			current = text;
			source = { text, doc: readMarkdown(text) };
			view.updateState(EditorState.create({ doc: source.doc, plugins }));
			options.onactive(activeTools(view.state));
		},
		address: () => linkRange(view.state).href,
		/** Says no when the address is not one a link may carry. An empty one takes the link off. */
		link(typed: string): boolean {
			const { from, to } = linkRange(view.state);
			const href = safeAddress(typed);
			if (typed.trim() && !href) return false;
			const tr = view.state.tr.removeMark(from, to, marks.link);
			if (href) {
				const mark = marks.link.create({ href });
				if (from === to) tr.insert(from, schema.text(href, [mark]));
				else tr.addMark(from, to, mark);
			}
			view.dispatch(tr);
			view.focus();
			return true;
		},
		focus: () => view.focus(),
		destroy: () => view.destroy()
	};
}
export type RichEditor = ReturnType<typeof createRichEditor>;
