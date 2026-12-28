import { asText } from '../utils/as-text';

/** What a field holds. The forms, lists, exports and the terminal all read it from here. */
export type FieldType = 'text' | 'email' | 'date' | 'number' | 'money' | 'bool' | 'enum' | 'ref';

export interface FieldDef {
	type: FieldType;
	/** Message key for the label. Without one the key is `<entity with dots as underscores>_<name>`. */
	label?: string;
	/** The field a record is known by: first column, and the link to the record. */
	identity?: boolean;
	readonly?: boolean;
	required?: boolean;
	/** Shown as a column in the Collection. */
	list?: boolean;
	/** Offered as a filter in the Collection (enum fields). */
	filter?: boolean;
	/** Fields with the same group share a card with this heading (a message key). */
	group?: string;
	wide?: boolean;
	/** A `text` field that holds more than a line. `rich` adds the formatting toolbar. */
	multiline?: boolean | 'rich';
	/** Messages for the values of an `enum` are `<prefix><value>`; without a prefix the key is
	 *  `<entity>_<field>_<value>`. */
	valuePrefix?: string;
	/** Values of an `enum`, in the order shown. */
	values?: string[];
	/** The entity a `ref` points to. */
	to?: string;
}

export interface CommandDef {
	/** `confirm` asks first; `undo` runs and offers to take it back; `none` just runs. */
	confirm?: 'confirm' | 'undo' | 'none';
	reversible?: boolean;
	offline?: 'queue' | 'online-only';
}

export interface EntityDef {
	/** `<area>.<entity>`, singular, such as `catalog.product`. */
	name: string;
	/** Message key for the entity's name. */
	label: string;
	weight: 'light' | 'heavy';
	/** The licence that switches the entity on. */
	licence: string;
	cache?: 'read' | 'none';
	conflict?: 'version-check' | 'last-write';
	collab?: 'merge' | 'lock' | 'none';
	fields: Record<string, FieldDef>;
	commands?: Record<string, CommandDef>;
}

export function defineEntity(def: EntityDef): EntityDef {
	const identities = Object.values(def.fields).filter((f) => f.identity).length;
	if (identities !== 1) {
		throw new Error(`${def.name}: exactly one identity field is needed, found ${identities}`);
	}
	for (const [name, field] of Object.entries(def.fields)) {
		if (field.type === 'enum' && !field.values?.length) {
			throw new Error(`${def.name}.${name}: an enum needs values`);
		}
		if (field.type === 'ref' && !field.to)
			throw new Error(`${def.name}.${name}: a ref needs a target`);
	}
	return def;
}

export class EntityRegistry {
	#all = new Map<string, EntityDef>();

	register(def: EntityDef): EntityDef {
		if (this.#all.has(def.name)) throw new Error(`entity ${def.name} is already registered`);
		this.#all.set(def.name, def);
		return def;
	}
	get(name: string): EntityDef | undefined {
		return this.#all.get(name);
	}
	all(): EntityDef[] {
		return [...this.#all.values()];
	}
	/** Entities a person may see, given the licences the business has. */
	licensed(licences: ReadonlySet<string>): EntityDef[] {
		return this.all().filter((e) => licences.has(e.licence));
	}
	/** Refs that point at an entity nobody registered; a module test fails on these. */
	danglingRefs(): string[] {
		const out: string[] = [];
		for (const def of this.#all.values()) {
			for (const [name, field] of Object.entries(def.fields)) {
				if (field.type === 'ref' && field.to && !this.#all.has(field.to)) {
					out.push(`${def.name}.${name} -> ${field.to}`);
				}
			}
		}
		return out;
	}
}

const keyOf = (entity: string, name: string) => `${entity.replaceAll('.', '_')}_${name}`;

/** The message key of a field's label. */
export const fieldLabelKey = (def: EntityDef, name: string) =>
	def.fields[name].label ?? keyOf(def.name, name);

/** The columns of a Collection by field name, identity first. */
export function listFieldsOf(def: EntityDef): string[] {
	const names = Object.entries(def.fields)
		.filter(([, f]) => f.list || f.identity)
		.map(([name]) => name);
	return names.sort(
		(a, b) => Number(def.fields[b].identity ?? false) - Number(def.fields[a].identity ?? false)
	);
}

export const csvCell = (value: unknown) => {
	const text = asText(value);
	// A cell that starts like a formula is quoted as text, so a spreadsheet does not run it.
	const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
	return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** CSV of rows for the listed fields: a header of labels, then one line per row. */
export function toCsv(
	def: EntityDef,
	rows: Record<string, unknown>[],
	t: (key: string) => string
): string {
	const names = listFieldsOf(def);
	const head = names.map((n) => csvCell(t(fieldLabelKey(def, n))));
	const lines = rows.map((row) => names.map((n) => csvCell(row[n])).join(','));
	return [head.join(','), ...lines].join('\n');
}

/** The message key of one value of an `enum`. */
export function valueKey(def: EntityDef, name: string, value: string) {
	const prefix = def.fields[name].valuePrefix;
	return prefix === undefined ? `${keyOf(def.name, name)}_${value}` : `${prefix}${value}`;
}
