/** Any value as text: nothing for null and undefined, JSON for an object. */
export function asText(value: unknown): string {
	if (value === null || value === undefined) return '';
	return typeof value === 'string' ? value : JSON.stringify(value);
}
