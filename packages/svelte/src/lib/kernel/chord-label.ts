const WORDS: Record<string, string> = {
	left: '←',
	right: '→',
	up: '↑',
	down: '↓',
	pageup: 'PgUp',
	pagedown: 'PgDn',
	enter: 'Enter',
	escape: 'Esc',
	// The key left of 1: ` on a US keyboard, " on a Turkish one. The label says which key, not which glyph.
	backquote: '`'
};

/** `mod+shift+p` as the person reads it: `Ctrl+Shift+P`, or `⌘⇧P` on a Mac. */
export function chordLabel(chord: string, isMac: boolean): string {
	const parts = chord.split('+').map((part) => {
		if (part === 'mod') return isMac ? '⌘' : 'Ctrl';
		if (part === 'alt') return isMac ? '⌥' : 'Alt';
		if (part === 'shift') return isMac ? '⇧' : 'Shift';
		if (part === 'ctrl') return isMac ? '⌃' : 'Ctrl';
		return WORDS[part] ?? (part.length === 1 ? part.toUpperCase() : part);
	});
	return isMac ? parts.join('') : parts.join('+');
}
