import type { CommandRegistry } from './commands';
import type { ContextKeys } from './context';

export interface Chord {
	key: string;
	ctrl: boolean;
	meta: boolean;
	alt: boolean;
	shift: boolean;
}

/** The part of a `KeyboardEvent` the service reads, so tests and non-DOM callers can pass plain objects. */
export interface KeyEventLike {
	key: string;
	code?: string;
	ctrlKey?: boolean;
	metaKey?: boolean;
	altKey?: boolean;
	shiftKey?: boolean;
	isComposing?: boolean;
	defaultPrevented?: boolean;
	target?: EventTarget | null;
	preventDefault: () => void;
}

const ALIASES: Record<string, string> = {
	esc: 'escape',
	left: 'arrowleft',
	right: 'arrowright',
	up: 'arrowup',
	down: 'arrowdown',
	space: ' ',
	plus: '+'
};

/** `mod+shift+p` → a chord. `mod` is Command on Apple platforms and Control elsewhere. */
export function parseChord(text: string, isMac: boolean): Chord {
	const chord: Chord = { key: '', ctrl: false, meta: false, alt: false, shift: false };
	for (const raw of text.toLowerCase().split('+')) {
		const part = raw.trim();
		if (part === 'mod') chord[isMac ? 'meta' : 'ctrl'] = true;
		else if (part === 'ctrl' || part === 'control') chord.ctrl = true;
		else if (part === 'cmd' || part === 'meta') chord.meta = true;
		else if (part === 'alt' || part === 'option') chord.alt = true;
		else if (part === 'shift') chord.shift = true;
		else if (part) chord.key = ALIASES[part] ?? part;
	}
	if (!chord.key) throw new Error(`keybinding has no key: "${text}"`);
	return chord;
}

/** The key of an event. With Alt held, macOS types symbols, so letters and digits come from `code`. */
function eventKey(event: KeyEventLike): string {
	// The key left of 1 types ` or " or ö by layout, so it is matched by its place, not its glyph.
	if (event.code === 'Backquote') return 'backquote';
	if (event.altKey) {
		const code = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(event.code ?? '');
		if (code) return (code[1] ?? code[2]).toLowerCase();
	}
	return event.key.toLowerCase();
}

export function matches(chord: Chord, event: KeyEventLike): boolean {
	return (
		chord.key === eventKey(event) &&
		chord.ctrl === !!event.ctrlKey &&
		chord.meta === !!event.metaKey &&
		chord.alt === !!event.altKey &&
		// Shift is part of the character for symbols, so only letters, digits and named keys check it.
		(chord.shift === !!event.shiftKey || (chord.key.length === 1 && !/[a-z0-9]/.test(chord.key)))
	);
}

const EDITING_KEYS = /^(arrow(left|right|up|down)|home|end|enter|backspace|delete|tab)$/;

/** Whether the event comes from a place where people write. */
function inText(target: EventTarget | null | undefined): boolean {
	if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
	const field = target.closest('input, textarea, select, [contenteditable]');
	if (!field) return false;
	if (field instanceof HTMLInputElement)
		return !/^(checkbox|radio|button|submit|reset|range|color|file|image)$/.test(field.type);
	return field.getAttribute('contenteditable') !== 'false';
}

/** Whether the key writes or moves the cursor. On Apple keyboards Alt still does both. */
const writes = ({ key, ctrl, meta, alt }: Chord, isMac: boolean): boolean =>
	!ctrl && !meta && (!alt || isMac) && (key.length === 1 || EDITING_KEYS.test(key));

interface Binding {
	chord: Chord;
	text: string;
	command: string;
	when?: string;
}

/**
 * Maps shortcuts to commands. Later bindings win over earlier ones, so a module or a person's own
 * setting overrides a default. A binding whose `when` is false, or whose command is disabled, is
 * skipped and the browser keeps the key.
 */
export class KeybindingService {
	readonly #bindings: Binding[] = [];
	readonly #commands: CommandRegistry;
	readonly #context: ContextKeys;
	readonly #isMac: boolean;

	constructor(
		commands: CommandRegistry,
		context: ContextKeys,
		isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)
	) {
		this.#commands = commands;
		this.#context = context;
		this.#isMac = isMac;
	}

	bind(text: string, command: string, when?: string): () => void {
		const binding: Binding = { chord: parseChord(text, this.#isMac), text, command, when };
		this.#bindings.push(binding);
		return () => {
			const at = this.#bindings.indexOf(binding);
			if (at >= 0) this.#bindings.splice(at, 1);
		};
	}

	/** Removes every binding of a command, e.g. before applying a person's own key for it. */
	unbind(command: string) {
		for (let i = this.#bindings.length - 1; i >= 0; i--) {
			if (this.#bindings[i].command === command) this.#bindings.splice(i, 1);
		}
	}

	/** The shortcut text of a command (the one that wins), for menus and tooltips. */
	shortcutOf(command: string): string | undefined {
		return this.#bindings.findLast((b) => b.command === command)?.text;
	}

	/** Commands that share a shortcut with another, so settings can warn about it. */
	conflicts(): string[][] {
		const byKey = new Map<string, Set<string>>();
		for (const b of this.#bindings) {
			const key = `${b.chord.ctrl}${b.chord.meta}${b.chord.alt}${b.chord.shift}${b.chord.key}${b.when ?? ''}`;
			byKey.set(key, (byKey.get(key) ?? new Set()).add(b.command));
		}
		return [...byKey.values()].filter((set) => set.size > 1).map((set) => [...set]);
	}

	/** Call from a window `keydown`. Returns true when a command took the key. */
	handle(event: KeyEventLike): boolean {
		if (event.defaultPrevented || event.isComposing) return false;
		const typing = inText(event.target);
		const binding = this.#bindings.findLast(
			(b) =>
				matches(b.chord, event) &&
				!(typing && writes(b.chord, this.#isMac)) &&
				this.#context.matches(b.when) &&
				this.#commands.enabled(b.command)
		);
		if (!binding) return false;
		event.preventDefault();
		void this.#commands.execute(binding.command);
		return true;
	}
}
