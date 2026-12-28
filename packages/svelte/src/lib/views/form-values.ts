export type Values = Record<string, string>;

/** Only what the person changed. A draft of every field would later put old values back over newer
 *  ones in fields nobody touched. */
export const editsOf = (values: Values, saved: Values): Values =>
	Object.fromEntries(Object.entries(values).filter(([name, value]) => value !== saved[name]));

/** Newer saved values under the person's own edits. */
export const rebase = (values: Values, saved: Values, next: Values): Values => ({
	...next,
	...editsOf(values, saved)
});
