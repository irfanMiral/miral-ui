import type { EntityRegistry, FieldDef } from './entities';
import { fieldLabelKey } from './entities';

export type SuggestKind =
	'keyword' | 'entity' | 'field' | 'command' | 'operator' | 'value' | 'template';

export interface Suggestion {
	/** What the list shows. */
	label: string;
	/** What replaces the word being typed. */
	insert: string;
	kind: SuggestKind;
	/** One line that says what it is, in the person's language. */
	detail: string;
	/** Leaves no space after it, so the next part can follow at once (`customer.`). */
	open?: boolean;
}

export interface SuggestContext {
	registry: EntityRegistry;
	/** Commands that can be run with `do`, with what each does in words. */
	commands: { id: string; detail: string; entity?: string }[];
	/** Message key to words. */
	t: (key: string) => string;
	/** Words for a keyword or operator: `where`, `order by`, `=`, `--apply`. Empty when none. */
	hint: (word: string) => string;
}

export interface Lexeme {
	text: string;
	start: number;
	end: number;
	kind: 'word' | 'str' | 'num' | 'sym' | 'flag';
}

/** Splits a line without ever failing, so a half-typed line still gets suggestions and colours. */
export function lex(line: string): Lexeme[] {
	const out: Lexeme[] = [];
	const re =
		/'(?:[^']|'')*'?|--[A-Za-z]*|<=|>=|!=|[=<>(),*]|-?\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_.]*|\S/g;
	for (let m = re.exec(line); m; m = re.exec(line)) {
		const text = m[0];
		const kind: Lexeme['kind'] = text.startsWith("'")
			? 'str'
			: text.startsWith('--')
				? 'flag'
				: /^-?\d/.test(text)
					? 'num'
					: /^[A-Za-z_]/.test(text)
						? 'word'
						: 'sym';
		out.push({ text, start: m.index, end: m.index + text.length, kind });
	}
	return out;
}

type Phase =
	| 'start'
	| 'cols'
	| 'from'
	| 'after'
	| 'condField'
	| 'condOp'
	| 'condValue'
	| 'orderBy'
	| 'orderField'
	| 'limit'
	| 'end'
	| 'doCmd';

interface State {
	phase: Phase;
	entity?: string;
	command?: string;
	field?: string;
	first: 'select' | 'do' | '';
	columns: number;
}

const OPS = ['=', '!=', '<', '<=', '>', '>=', 'like'];

function walk(done: Lexeme[]): State {
	const s: State = { phase: 'start', first: '', columns: 0 };
	let inList = false;
	for (const tok of done) {
		const w = tok.text.toLowerCase();
		if (inList) {
			if (w === ')') inList = false;
			if (!inList) s.phase = 'after';
			continue;
		}
		switch (s.phase) {
			case 'start':
				if (w !== 'select' && w !== 'do') break;
				s.phase = w === 'do' ? 'doCmd' : 'cols';
				s.first = w;
				break;
			case 'cols':
				if (w === 'from') s.phase = 'from';
				else if (w !== ',') s.columns++;
				break;
			case 'from':
				s.entity = tok.text;
				s.phase = 'after';
				break;
			case 'doCmd':
				s.command = tok.text;
				s.phase = 'after';
				break;
			case 'after':
				if (w === 'where') s.phase = 'condField';
				else if (w === 'order') s.phase = 'orderBy';
				else if (w === 'limit') s.phase = 'limit';
				else if (w === 'and' || w === 'or') s.phase = 'condField';
				break;
			case 'condField':
				if (w === 'not' || w === '(') break;
				s.field = tok.text;
				s.phase = 'condOp';
				break;
			case 'condOp':
				if (OPS.includes(w)) s.phase = 'condValue';
				else if (w === 'in') s.phase = 'condValue';
				else if (w === 'null') s.phase = 'after';
				break;
			case 'condValue':
				if (w === '(') inList = true;
				else s.phase = 'after';
				break;
			case 'orderBy':
				if (w === 'by') s.phase = 'orderField';
				break;
			case 'orderField':
				if (w === ',') break;
				if (w === 'asc' || w === 'desc') break;
				if (w === 'limit') s.phase = 'limit';
				break;
			case 'limit':
				s.phase = 'end';
				break;
		}
	}
	return s;
}

/** The field a dotted path ends on, following `ref` fields. */
function resolve(
	registry: EntityRegistry,
	entity: string | undefined,
	path: string
): { def?: FieldDef; entity?: string } {
	let current = entity;
	let def: FieldDef | undefined;
	for (const part of path.split('.')) {
		if (!current) return {};
		def = registry.get(current)?.fields[part];
		if (!def) return {};
		current = def.type === 'ref' ? def.to : undefined;
	}
	return { def, entity: current };
}

function matchScore(candidate: string, prefix: string): number {
	if (!prefix) return 1;
	const c = candidate.toLowerCase();
	const p = prefix.toLowerCase();
	if (c === p) return 0;
	if (c.startsWith(p)) return 1;
	// A segment start counts too: `pr` finds `catalog.product`'s "product".
	if (c.split(/[.\s_]/).some((part) => part.startsWith(p))) return 2;
	let i = 0;
	for (const ch of c) if (ch === p[i]) i++;
	// Letters in order ("cstm" finds "customer"), but only from three typed letters, or two letters
	// would match nearly everything.
	return p.length >= 3 && i === p.length ? 3 : -1;
}

/** What could come next, for the word being typed. Empty when nothing is known. */
export function suggest(line: string, ctx: SuggestContext, max = 8): Suggestion[] {
	const toks = lex(line);
	const last = toks.at(-1);
	const endsWithSpace = /\s$/.test(line);
	let prefix = '';
	let done = toks;
	if (!endsWithSpace && last) {
		if (last.kind === 'str') return [];
		if (last.kind === 'word' || last.kind === 'flag') {
			prefix = last.text;
			done = toks.slice(0, -1);
		}
	}
	const s = walk(done);
	const registry = ctx.registry;
	const kw = (word: string, label = word): Suggestion => ({
		label,
		insert: word,
		kind: 'keyword',
		detail: ctx.hint(word)
	});

	const fieldsOf = (entity: string | undefined, path: string): Suggestion[] => {
		const dot = path.lastIndexOf('.');
		const base = dot >= 0 ? path.slice(0, dot) : '';
		let target = entity;
		if (base) target = resolve(registry, entity, base).def?.to ?? undefined;
		const defs = target ? [registry.get(target)] : registry.all();
		const out: Suggestion[] = [];
		for (const def of defs) {
			if (!def) continue;
			for (const [name, f] of Object.entries(def.fields)) {
				if (f.type !== 'ref' && name === 'id') continue;
				const full = base ? `${base}.${name}` : name;
				out.push({
					label: full,
					insert: full + (f.type === 'ref' ? '.' : ''),
					kind: 'field',
					detail: f.type === 'ref' ? `→ ${f.to}` : ctx.t(fieldLabelKey(def, name)),
					open: f.type === 'ref'
				});
			}
		}
		return out;
	};
	const entityOfPhase = () => s.entity ?? entityFromLine(toks, registry);

	let pool: Suggestion[] = [];
	switch (s.phase) {
		case 'start':
			pool = [kw('select'), kw('do')];
			break;
		case 'cols':
			if (done.length === 1 && !prefix) {
				pool = registry.all().map((e) => ({
					label: `* from ${e.name}`,
					insert: `* from ${e.name}`,
					kind: 'template' as const,
					detail: ctx.t(e.label)
				}));
			} else {
				pool = [
					...(s.columns === 0 ? [kw('*')] : [kw('from')]),
					...fieldsOf(entityFromLine(toks, registry), prefix)
				];
			}
			break;
		case 'from':
			pool = registry.all().map((e) => ({
				label: e.name,
				insert: e.name,
				kind: 'entity' as const,
				detail: ctx.t(e.label)
			}));
			break;
		case 'doCmd':
			pool = ctx.commands.map((c) => ({
				label: c.id,
				insert: c.id,
				kind: 'command' as const,
				detail: c.detail
			}));
			break;
		case 'after':
			pool =
				s.first === 'do'
					? [kw('where'), kw('--apply')]
					: [kw('where'), kw('order by'), kw('limit'), kw('and'), kw('or')];
			break;
		case 'condField':
			pool = fieldsOf(
				s.first === 'do' ? ctx.commands.find((c) => c.id === s.command)?.entity : entityOfPhase(),
				prefix
			);
			break;
		case 'condOp': {
			const entity =
				s.first === 'do' ? ctx.commands.find((c) => c.id === s.command)?.entity : entityOfPhase();
			const type = resolve(registry, entity, s.field ?? '').def?.type;
			const ops =
				type === 'number' || type === 'money' || type === 'date'
					? ['=', '!=', '<', '<=', '>', '>=', 'in', 'is null']
					: type === 'bool' || type === 'enum'
						? ['=', '!=', 'in', 'is null']
						: ['=', '!=', 'like', 'in', 'is null'];
			pool = ops.map((o) => ({
				label: o,
				insert: o,
				kind: 'operator' as const,
				detail: ctx.hint(o)
			}));
			break;
		}
		case 'condValue': {
			const entity =
				s.first === 'do' ? ctx.commands.find((c) => c.id === s.command)?.entity : entityOfPhase();
			const resolved = resolve(registry, entity, s.field ?? '').def;
			if (resolved?.type === 'enum') {
				const base = `${(entity ?? '').replaceAll('.', '_')}_${s.field}_`;
				pool = (resolved.values ?? []).map((v) => ({
					label: v,
					insert: `'${v}'`,
					kind: 'value' as const,
					detail: ctx.t((resolved.valuePrefix ?? base) + v)
				}));
			} else if (resolved?.type === 'bool') {
				pool = ['true', 'false'].map((v) => ({
					label: v,
					insert: v,
					kind: 'value' as const,
					detail: ''
				}));
			} else if (resolved?.type === 'date') {
				pool = [{ label: 'today', insert: 'today', kind: 'value', detail: ctx.hint('today') }];
			}
			break;
		}
		case 'orderBy':
			pool = [kw('by')];
			break;
		case 'orderField':
			pool = [
				...fieldsOf(entityOfPhase(), prefix),
				...(done.length && /^(?!.*(asc|desc)$)/i.test(done.at(-1)!.text)
					? [kw('asc'), kw('desc')]
					: []),
				kw('limit')
			];
			break;
		case 'limit':
			pool = ['10', '50', '100', '500'].map((n) => ({
				label: n,
				insert: n,
				kind: 'value' as const,
				detail: ''
			}));
			break;
	}

	return pool
		.map((item) => ({ item, score: matchScore(item.label, prefix) }))
		.filter((x) => x.score >= 0 && x.item.label.toLowerCase() !== prefix.toLowerCase())
		.sort((a, b) => a.score - b.score)
		.slice(0, max)
		.map((x) => x.item);
}

function entityFromLine(toks: Lexeme[], registry: EntityRegistry): string | undefined {
	const i = toks.findIndex((t) => t.text.toLowerCase() === 'from');
	const name = i >= 0 ? toks[i + 1]?.text : undefined;
	return name && registry.get(name) ? name : undefined;
}

/** The line after taking a suggestion: the typed word is replaced, a space follows. */
export function applySuggestion(line: string, s: Suggestion): string {
	const toks = lex(line);
	const last = toks.at(-1);
	const typing = last && !/\s$/.test(line) && (last.kind === 'word' || last.kind === 'flag');
	let base = typing ? line.slice(0, last.start) : line;
	if (!typing && base && !/[\s(]$/.test(base)) base += ' ';
	return base + s.insert + (s.open ? '' : ' ');
}
