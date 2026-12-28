import MarkdownIt from 'markdown-it';
import {
	defaultMarkdownSerializer,
	MarkdownParser,
	MarkdownSerializer
} from 'prosemirror-markdown';
import { Schema, type Node } from 'prosemirror-model';

const SAFE = /^(https?:|mailto:|tel:|\/(?!\/))/i;
/** The address as a link may carry it, or nothing for one that could run a script. */
export function safeAddress(typed: string): string | undefined {
	const address = typed.trim();
	if (!address || /\s/.test(address)) return undefined;
	if (SAFE.test(address)) return address;
	return /^[a-z][a-z\d+.-]*:(?!\d)/i.test(address) || address.startsWith('/')
		? undefined
		: `https://${address}`;
}

export const schema = new Schema({
	nodes: {
		doc: { content: 'block+' },
		paragraph: {
			content: 'inline*',
			group: 'block',
			parseDOM: [{ tag: 'p' }],
			toDOM: () => ['p', 0]
		},
		heading: {
			attrs: { level: { default: 3 } },
			content: 'inline*',
			group: 'block',
			defining: true,
			parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level } })),
			toDOM: (node) => [`h${node.attrs.level}`, 0]
		},
		blockquote: {
			content: 'block+',
			group: 'block',
			defining: true,
			parseDOM: [{ tag: 'blockquote' }],
			toDOM: () => ['blockquote', 0]
		},
		bullet_list: {
			content: 'list_item+',
			group: 'block',
			parseDOM: [{ tag: 'ul' }],
			toDOM: () => ['ul', 0]
		},
		ordered_list: {
			attrs: { order: { default: 1 } },
			content: 'list_item+',
			group: 'block',
			parseDOM: [{ tag: 'ol', getAttrs: (el) => ({ order: (el as HTMLOListElement).start }) }],
			toDOM: (node) => ['ol', { start: Number(node.attrs.order) }, 0]
		},
		list_item: {
			content: 'paragraph block*',
			defining: true,
			parseDOM: [{ tag: 'li' }],
			toDOM: () => ['li', 0]
		},
		hard_break: {
			inline: true,
			group: 'inline',
			selectable: false,
			parseDOM: [{ tag: 'br' }],
			toDOM: () => ['br']
		},
		text: { group: 'inline' }
	},
	marks: {
		link: {
			attrs: { href: {} },
			inclusive: false,
			parseDOM: [
				{
					tag: 'a[href]',
					getAttrs: (el) => {
						const href = safeAddress(el.getAttribute('href') ?? '');
						return href ? { href } : false;
					}
				}
			],
			toDOM: (mark) => ['a', { href: String(mark.attrs.href) }, 0]
		},
		em: {
			parseDOM: [{ tag: 'i' }, { tag: 'em' }],
			toDOM: () => ['em', 0]
		},
		strong: {
			parseDOM: [{ tag: 'strong' }, { tag: 'b' }],
			toDOM: () => ['strong', 0]
		}
	}
});

// Only what the editor can show is read as a mark; the rest stays as the words that were typed.
const reader = new MarkdownIt('zero').enable([
	'heading',
	'list',
	'blockquote',
	'emphasis',
	'link',
	'newline',
	'escape'
]);

// Markdown takes no mark between a sign and a letter, so "**Note:**text" would come back with its
// stars showing. Here a star counts wherever no space is on its inner side.
class InlineState extends reader.inline.State {
	override scanDelims(start: number, canSplitWord: boolean) {
		const found = super.scanDelims(start, canSplitWord);
		if (this.src[start] !== '*') return found;
		const solid = (char: string | undefined) => char !== undefined && !/\s/.test(char);
		return {
			...found,
			can_open: solid(this.src[start + found.length]),
			can_close: solid(this.src[start - 1])
		};
	}
}
reader.inline.State = InlineState;

const parser = new MarkdownParser(schema, reader, {
	paragraph: { block: 'paragraph' },
	heading: { block: 'heading', getAttrs: (token) => ({ level: Number(token.tag.slice(1)) }) },
	blockquote: { block: 'blockquote' },
	bullet_list: { block: 'bullet_list' },
	ordered_list: {
		block: 'ordered_list',
		getAttrs: (token) => ({ order: Number(token.attrGet('start') ?? 1) })
	},
	list_item: { block: 'list_item' },
	hardbreak: { node: 'hard_break' },
	softbreak: { node: 'hard_break' },
	em: { mark: 'em' },
	strong: { mark: 'strong' },
	link: { mark: 'link', getAttrs: (token) => ({ href: token.attrGet('href') }) }
});

const { nodes, marks } = defaultMarkdownSerializer;
const serializer = new MarkdownSerializer(
	{
		doc: (state, node) => state.renderContent(node),
		paragraph: nodes.paragraph,
		heading: nodes.heading,
		blockquote: nodes.blockquote,
		bullet_list: (state, node) => state.renderList(node, '  ', () => '- '),
		ordered_list: nodes.ordered_list,
		list_item: nodes.list_item,
		text: nodes.text,
		hard_break: (state) => state.write('\n')
	},
	{
		strong: marks.strong,
		em: marks.em,
		link: {
			open: '[',
			close: (_state, mark) => `](${String(mark.attrs.href).replace(/[()]/g, '\\$&')})`
		}
	}
);

export const readMarkdown = (text: string): Node => parser.parse(text);
export const writeMarkdown = (doc: Node): string => serializer.serialize(doc, { tightLists: true });
