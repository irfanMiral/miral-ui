export interface LookupOption {
	value: string;
	label: string;
	disabled?: boolean;
	/** A second fact that tells two alike names apart, like a price or a phone number. */
	hint?: string;
	/** Stands at the end of the line, like a stock. */
	end?: string;
}

/** Where the choices come from when there are too many to load them all. */
export interface LookupSource {
	/** The matches for what was typed; nothing typed asks for the first ones. */
	search: (query: string, signal: AbortSignal) => Promise<LookupOption[]>;
	/** The words for a value that was not found by searching, like the one a record was saved with. */
	name: (value: string) => string | Promise<string>;
	/** Shown when nothing matches. */
	empty: string;
}
