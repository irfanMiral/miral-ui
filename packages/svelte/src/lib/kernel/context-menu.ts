/**
 * What a right click landed on. `type` says what kind of thing it is (`customer`, `invoice`), and
 * every plain field (`id`, `status`, `href`) becomes a context key `target.<field>`, so commands
 * decide where they appear with a `when` like `target.type == 'customer' && target.status == 'active'`.
 * The whole object is passed to the command's `run`.
 */
export interface ContextTarget {
	type: string;
	[field: string]: unknown;
}

/** Context keys of the last target; set before the menu opens, removed when it closes. */
export function targetKeys(target: ContextTarget): Record<string, string | number | boolean> {
	const keys: Record<string, string | number | boolean> = {};
	for (const [field, value] of Object.entries(target)) {
		if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
			keys[`target.${field}`] = value;
		}
	}
	return keys;
}

/** Where the pointer was, or the middle of the element when the menu key opened it. */
export function anchorOf(event: MouseEvent): { x: number; y: number } {
	if (event.clientX !== 0 || event.clientY !== 0) return { x: event.clientX, y: event.clientY };
	const rect = (event.currentTarget as Element | null)?.getBoundingClientRect();
	return rect ? { x: rect.left + 16, y: rect.top + rect.height / 2 } : { x: 0, y: 0 };
}
