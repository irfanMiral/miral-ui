import { asText } from '../utils/as-text';
import type { EntityRegistry } from './entities';

/** USQL: SQL-like reads over registry entities, and `do` for commands. Never database tables. */

export type Literal = string | number | boolean | null | { today: true };
export type Op = '=' | '!=' | '<' | '<=' | '>' | '>=' | 'like' | 'in' | 'is null' | 'is not null';

export type Cond =
	| { kind: 'cmp'; field: string; op: Op; value: Literal | Literal[] }
	| { kind: 'and'; left: Cond; right: Cond }
	| { kind: 'or'; left: Cond; right: Cond }
	| { kind: 'not'; inner: Cond };

export interface Select {
	kind: 'select';
	columns: string[];
	entity: string;
	where?: Cond;
	order: { field: string; desc: boolean }[];
	limit?: number;
}

export interface Do {
	kind: 'do';
	command: string;
	where?: Cond;
	apply: boolean;
}

export type Statement = Select | Do;

export class UsqlError extends Error {
	constructor(
		message: string,
		readonly at: number
	) {
		super(message);
	}
}

type Token = { type: 'word' | 'str' | 'num' | 'sym'; text: string; at: number };

const SYMBOLS = ['<=', '>=', '!=', '--', '=', '<', '>', '(', ')', ',', '*'];

function tokenize(input: string): Token[] {
	const out: Token[] = [];
	let i = 0;
	while (i < input.length) {
		const c = input[i];
		if (/\s/.test(c)) {
			i++;
		} else if (c === "'") {
			let j = i + 1;
			let text = '';
			while (j < input.length && !(input[j] === "'" && input[j + 1] !== "'")) {
				if (input[j] === "'") j++;
				text += input[j++];
			}
			if (j >= input.length) throw new UsqlError('text is not closed', i);
			out.push({ type: 'str', text, at: i });
			i = j + 1;
		} else if (/[0-9]/.test(c) || (c === '-' && /[0-9]/.test(input[i + 1] ?? ''))) {
			const m = /^-?\d+(\.\d+)?/.exec(input.slice(i))!;
			out.push({ type: 'num', text: m[0], at: i });
			i += m[0].length;
		} else if (/[A-Za-z_]/.test(c)) {
			const m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(input.slice(i))!;
			out.push({ type: 'word', text: m[0], at: i });
			i += m[0].length;
		} else {
			const sym = SYMBOLS.find((s) => input.startsWith(s, i));
			if (!sym) throw new UsqlError(`unexpected "${c}"`, i);
			out.push({ type: 'sym', text: sym, at: i });
			i += sym.length;
		}
	}
	return out;
}

class Parser {
	#i = 0;
	constructor(
		readonly tokens: Token[],
		readonly length: number
	) {}

	get peek(): Token | undefined {
		return this.tokens[this.#i];
	}
	get at() {
		return this.peek?.at ?? this.length;
	}
	next(): Token {
		const t = this.tokens[this.#i++];
		if (!t) throw new UsqlError('the statement ends too soon', this.length);
		return t;
	}
	is(word: string): boolean {
		const t = this.peek;
		return !!t && (t.type === 'word' || t.type === 'sym') && t.text.toLowerCase() === word;
	}
	eat(word: string): boolean {
		if (!this.is(word)) return false;
		this.#i++;
		return true;
	}
	expect(word: string) {
		if (!this.eat(word)) throw new UsqlError(`expected "${word}"`, this.at);
	}
	name(what: string): string {
		const t = this.next();
		if (t.type !== 'word') throw new UsqlError(`expected ${what}`, t.at);
		return t.text;
	}
	done() {
		if (this.peek) throw new UsqlError(`unexpected "${this.peek.text}"`, this.peek.at);
	}

	literal(): Literal {
		const t = this.next();
		if (t.type === 'str') return t.text;
		if (t.type === 'num') return Number(t.text);
		if (t.type === 'word') {
			const w = t.text.toLowerCase();
			if (w === 'true') return true;
			if (w === 'false') return false;
			if (w === 'null') return null;
			if (w === 'today') return { today: true };
		}
		throw new UsqlError('expected a value', t.at);
	}

	cond(): Cond {
		let left = this.and();
		while (this.eat('or')) left = { kind: 'or', left, right: this.and() };
		return left;
	}
	and(): Cond {
		let left = this.not();
		while (this.eat('and')) left = { kind: 'and', left, right: this.not() };
		return left;
	}
	not(): Cond {
		if (this.eat('not')) return { kind: 'not', inner: this.not() };
		if (this.eat('(')) {
			const inner = this.cond();
			this.expect(')');
			return inner;
		}
		const field = this.name('a field');
		if (this.eat('is')) {
			const negated = this.eat('not');
			this.expect('null');
			return { kind: 'cmp', field, op: negated ? 'is not null' : 'is null', value: null };
		}
		if (this.eat('in')) {
			this.expect('(');
			const values = [this.literal()];
			while (this.eat(',')) values.push(this.literal());
			this.expect(')');
			return { kind: 'cmp', field, op: 'in', value: values };
		}
		if (this.eat('like')) return { kind: 'cmp', field, op: 'like', value: this.literal() };
		const t = this.next();
		const ops = ['=', '!=', '<', '<=', '>', '>='];
		if (t.type !== 'sym' || !ops.includes(t.text))
			throw new UsqlError('expected a comparison', t.at);
		return { kind: 'cmp', field, op: t.text as Op, value: this.literal() };
	}
}

export function parse(input: string): Statement {
	const p = new Parser(tokenize(input), input.length);
	if (p.eat('select')) {
		const columns: string[] = [];
		if (!p.eat('*')) {
			columns.push(p.name('a field'));
			while (p.eat(',')) columns.push(p.name('a field'));
		}
		p.expect('from');
		const entity = p.name('an entity');
		const stmt: Select = { kind: 'select', columns, entity, order: [] };
		if (p.eat('where')) stmt.where = p.cond();
		if (p.eat('order')) {
			p.expect('by');
			do {
				const field = p.name('a field');
				const desc = p.eat('desc');
				if (!desc) p.eat('asc');
				stmt.order.push({ field, desc });
			} while (p.eat(','));
		}
		if (p.eat('limit')) {
			const t = p.next();
			if (t.type !== 'num' || !Number.isInteger(Number(t.text)) || Number(t.text) < 1)
				throw new UsqlError('limit is a whole number above 0', t.at);
			stmt.limit = Number(t.text);
		}
		p.done();
		return stmt;
	}
	if (p.eat('do')) {
		const stmt: Do = { kind: 'do', command: p.name('a command'), apply: false };
		if (p.eat('where')) stmt.where = p.cond();
		if (p.eat('--')) {
			p.expect('apply');
			stmt.apply = true;
		}
		p.done();
		return stmt;
	}
	throw new UsqlError('start with select or do', 0);
}

/** A statement checked against the registry; what runs is exactly this, never the raw text. */
export interface Plan {
	entity: string;
	columns: string[];
	where?: Cond;
	order: { field: string; desc: boolean }[];
	limit: number;
}

export const DEFAULT_LIMIT = 50;
export const MAX_LIMIT = 500;

/** Walks `a.b.c` along ref fields; the last part must be a field of the entity it reaches. */
function checkPath(registry: EntityRegistry, entity: string, path: string): void {
	let current = entity;
	const parts = path.split('.');
	parts.forEach((part, i) => {
		const def = registry.get(current);
		const field = def?.fields[part];
		if (!field) throw new UsqlError(`${current} has no field "${part}"`, 0);
		if (i < parts.length - 1) {
			if (field.type !== 'ref' || !field.to) throw new UsqlError(`"${part}" is not a reference`, 0);
			current = field.to;
		}
	});
}

function checkCond(registry: EntityRegistry, entity: string, cond: Cond | undefined) {
	if (!cond) return;
	if (cond.kind === 'cmp') return checkPath(registry, entity, cond.field);
	if (cond.kind === 'not') return checkCond(registry, entity, cond.inner);
	checkCond(registry, entity, cond.left);
	checkCond(registry, entity, cond.right);
}

export function plan(registry: EntityRegistry, stmt: Select): Plan {
	const def = registry.get(stmt.entity);
	if (!def) throw new UsqlError(`unknown entity "${stmt.entity}"`, 0);
	const columns = stmt.columns.length
		? stmt.columns
		: Object.entries(def.fields)
				.filter(([, f]) => f.list || f.identity)
				.map(([name]) => name);
	for (const c of columns) checkPath(registry, stmt.entity, c);
	for (const o of stmt.order) checkPath(registry, stmt.entity, o.field);
	checkCond(registry, stmt.entity, stmt.where);
	return {
		entity: stmt.entity,
		columns,
		...(stmt.where ? { where: stmt.where } : {}),
		order: stmt.order,
		limit: Math.min(stmt.limit ?? DEFAULT_LIMIT, MAX_LIMIT)
	};
}

type Row = Record<string, unknown>;

const lookup = (row: Row, path: string): unknown =>
	path
		.split('.')
		.reduce<unknown>((v, k) => (v && typeof v === 'object' ? (v as Row)[k] : undefined), row);

function literalValue(value: Literal, today: string): unknown {
	return value !== null && typeof value === 'object' ? today : value;
}

function compare(a: unknown, b: unknown): number {
	if (typeof a === 'number' && typeof b === 'number') return a - b;
	return asText(a).localeCompare(asText(b));
}

function test(cond: Cond, row: Row, today: string): boolean {
	if (cond.kind === 'and') return test(cond.left, row, today) && test(cond.right, row, today);
	if (cond.kind === 'or') return test(cond.left, row, today) || test(cond.right, row, today);
	if (cond.kind === 'not') return !test(cond.inner, row, today);
	const actual = lookup(row, cond.field);
	switch (cond.op) {
		case 'is null':
			return actual === null || actual === undefined;
		case 'is not null':
			return actual !== null && actual !== undefined;
		case 'in':
			return (cond.value as Literal[]).some((v) => literalValue(v, today) === actual);
		case 'like': {
			const pattern = String(literalValue(cond.value as Literal, today))
				.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
				.replaceAll('%', '.*');
			return new RegExp(`^${pattern}$`, 'i').test(asText(actual));
		}
	}
	const wanted = literalValue(cond.value as Literal, today);
	const c = compare(actual, wanted);
	return {
		'=': actual === wanted,
		'!=': actual !== wanted,
		'<': c < 0,
		'<=': c <= 0,
		'>': c > 0,
		'>=': c >= 0
	}[cond.op];
}

/** Runs a plan over rows already loaded (the cached set, or a page the API returned). */
export function run(p: Plan, rows: Row[], today = new Date().toISOString().slice(0, 10)): Row[] {
	const kept = p.where ? rows.filter((row) => test(p.where!, row, today)) : [...rows];
	for (const o of [...p.order].reverse()) {
		kept.sort((a, b) => (o.desc ? -1 : 1) * compare(lookup(a, o.field), lookup(b, o.field)));
	}
	return kept
		.slice(0, p.limit)
		.map((row) => Object.fromEntries(p.columns.map((c) => [c, lookup(row, c)])));
}
