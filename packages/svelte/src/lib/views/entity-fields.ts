import { fieldLabelKey, valueKey, type EntityDef } from '../kernel/entities';
import type { ChoiceFilter, FormField } from './types';

/**
 * The fields a form shows, in declaration order. `t` turns a message key into the words of the
 * current language. Read-only fields and refs (picked elsewhere) are left out.
 */
export function formFieldsOf(def: EntityDef, t: (key: string) => string): FormField[] {
	return Object.entries(def.fields)
		.filter(([, f]) => !f.readonly && f.type !== 'ref')
		.map(([name, f]) => ({
			name,
			label: t(fieldLabelKey(def, name)),
			...(f.required ? { required: true } : {}),
			...(f.wide ? { wide: true } : {}),
			...(f.group ? { group: t(f.group) } : {}),
			...(f.type === 'email' ? { type: 'email' as const } : {}),
			...(f.type === 'date' ? { type: 'date' as const } : {}),
			...(f.type === 'enum'
				? {
						type: 'select' as const,
						items: (f.values ?? []).map((value) => ({
							value,
							label: t(valueKey(def, name, value))
						}))
					}
				: {}),
			...(f.multiline === 'rich' ? { type: 'richtext' as const } : {}),
			...(f.multiline === true ? { type: 'textarea' as const } : {})
		}));
}

/** The filters of a Collection: one per enum field marked `filter`, with an "all" choice first. */
export function filtersOf(def: EntityDef, t: (key: string) => string, all: string): ChoiceFilter[] {
	return Object.entries(def.fields)
		.filter(([, f]) => f.filter && f.type === 'enum')
		.map(([name, f]) => ({
			name,
			label: t(fieldLabelKey(def, name)),
			items: [
				{ value: '', label: all },
				...(f.values ?? []).map((value) => ({
					value,
					label: t(valueKey(def, name, value))
				}))
			]
		}));
}
