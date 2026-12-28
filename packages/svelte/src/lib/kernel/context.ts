/**
 * Context keys and `when` conditions.
 *
 * Keys hold facts about the workbench (`editor.type`, `editor.dirty`, `mobile`,
 * `permission.sales.customer.write`). A `when` string is a small expression over them, shared by
 * commands, menus and keybindings so something that does not apply is hidden everywhere at once.
 *
 *   when := or            or  := and ('||' and)*      and := not ('&&' not)*
 *   not  := '!' not | cmp   cmp := atom (op atom)?   op := == != > >= < <=
 *   atom := key | 'text' | number | true | false | '(' when ')'
 *
 * The evaluator never uses `eval`; unknown keys are `undefined`, which is falsy.
 */
export type ContextValue = string | number | boolean | undefined;

type Node =
	| { t: 'key'; name: string }
	| { t: 'lit'; value: ContextValue }
	| { t: 'not'; arg: Node }
	| { t: 'and' | 'or'; left: Node; right: Node }
	| { t: 'eq' | 'ne' | 'gt' | 'ge' | 'lt' | 'le'; left: Node; right: Node };

const COMPARE: Record<string, 'eq' | 'ne' | 'gt' | 'ge' | 'lt' | 'le'> = {
	'==': 'eq',
	'!=': 'ne',
	'>': 'gt',
	'>=': 'ge',
	'<': 'lt',
	'<=': 'le'
};

const TOKEN =
	/\s*(&&|\|\||==|!=|>=|<=|>|<|!|\(|\)|'[^']*'|"[^"]*"|-?\d+(?:\.\d+)?|[A-Za-z_][\w.\-:]*)/y;

function tokenize(source: string): string[] {
	const tokens: string[] = [];
	TOKEN.lastIndex = 0;
	let end = 0;
	while (end < source.length) {
		TOKEN.lastIndex = end;
		const match = TOKEN.exec(source);
		if (!match) {
			if (source.slice(end).trim() === '') break;
			throw new Error(`when: unexpected input at ${end} in "${source}"`);
		}
		tokens.push(match[1]);
		end = TOKEN.lastIndex;
	}
	return tokens;
}

function parse(source: string): Node {
	const tokens = tokenize(source);
	let at = 0;
	const peek = () => tokens[at];
	const take = () => tokens[at++];

	function atom(): Node {
		const token = take();
		if (token === undefined) throw new Error(`when: unexpected end in "${source}"`);
		if (token === '(') {
			const inner = or();
			if (take() !== ')') throw new Error(`when: missing ")" in "${source}"`);
			return inner;
		}
		if (token === 'true') return { t: 'lit', value: true };
		if (token === 'false') return { t: 'lit', value: false };
		if (/^["']/.test(token)) return { t: 'lit', value: token.slice(1, -1) };
		if (/^-?\d/.test(token)) return { t: 'lit', value: Number(token) };
		if (/^[A-Za-z_]/.test(token)) return { t: 'key', name: token };
		throw new Error(`when: unexpected "${token}" in "${source}"`);
	}
	function compare(): Node {
		const left = atom();
		const op = peek();
		if (op !== undefined && op in COMPARE) {
			take();
			return { t: COMPARE[op], left, right: atom() };
		}
		return left;
	}
	function not(): Node {
		if (peek() === '!') {
			take();
			return { t: 'not', arg: not() };
		}
		return compare();
	}
	function and(): Node {
		let left = not();
		while (peek() === '&&') {
			take();
			left = { t: 'and', left, right: not() };
		}
		return left;
	}
	function or(): Node {
		let left = and();
		while (peek() === '||') {
			take();
			left = { t: 'or', left, right: and() };
		}
		return left;
	}

	const root = or();
	if (at < tokens.length) throw new Error(`when: unexpected "${tokens[at]}" in "${source}"`);
	return root;
}

const parsed = new Map<string, Node>();

export class ContextKeys {
	readonly #values = new Map<string, ContextValue>();
	readonly #listeners = new Set<() => void>();

	set(name: string, value: ContextValue) {
		if (this.#values.get(name) === value) return;
		if (value === undefined) this.#values.delete(name);
		else this.#values.set(name, value);
		for (const listener of this.#listeners) listener();
	}

	/** Answers keys nobody `set`, like `permission.<name>` where a wildcard grants any name. */
	resolver?: (name: string) => ContextValue;

	get(name: string): ContextValue {
		return this.#values.get(name) ?? this.resolver?.(name);
	}

	/** Runs after any key changes; returns the function that stops listening. */
	subscribe(listener: () => void): () => void {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	/** True when the condition holds. An empty or missing condition always holds. */
	matches(when: string | undefined): boolean {
		if (!when?.trim()) return true;
		let node = parsed.get(when);
		if (!node) {
			node = parse(when);
			parsed.set(when, node);
		}
		return Boolean(this.#evaluate(node));
	}

	#evaluate(node: Node): ContextValue {
		switch (node.t) {
			case 'key':
				return this.get(node.name);
			case 'lit':
				return node.value;
			case 'not':
				return !this.#evaluate(node.arg);
			case 'and':
				return this.#evaluate(node.left) && this.#evaluate(node.right);
			case 'or':
				return this.#evaluate(node.left) || this.#evaluate(node.right);
			case 'eq':
				return String(this.#evaluate(node.left)) === String(this.#evaluate(node.right));
			case 'ne':
				return String(this.#evaluate(node.left)) !== String(this.#evaluate(node.right));
			default: {
				// Ordering compares numbers; a missing or non-numeric key never orders.
				const left = Number(this.#evaluate(node.left));
				const right = Number(this.#evaluate(node.right));
				if (Number.isNaN(left) || Number.isNaN(right)) return false;
				return node.t === 'gt'
					? left > right
					: node.t === 'ge'
						? left >= right
						: node.t === 'lt'
							? left < right
							: left <= right;
			}
		}
	}
}
