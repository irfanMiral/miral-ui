import { describe, expect, it, vi } from 'vitest';
import { CommandRegistry } from './commands';
import { ContextKeys } from './context';
import { KeybindingService, matches, parseChord, type KeyEventLike } from './keybindings';

/** A key event that records `preventDefault`, like the real one. */
const key = (init: Partial<KeyEventLike> & { key: string }): KeyEventLike => {
	const event: KeyEventLike = {
		defaultPrevented: false,
		...init,
		preventDefault: () => {
			event.defaultPrevented = true;
		}
	};
	return event;
};

describe('when conditions', () => {
	const ctx = new ContextKeys();
	ctx.set('editor.type', 'customer');
	ctx.set('editor.dirty', true);
	ctx.set('mobile', false);
	ctx.set('count', 3);

	it.each([
		['', true],
		['editor.dirty', true],
		['mobile', false],
		['!mobile', true],
		['missing', false],
		['!missing', true],
		["editor.type == 'customer'", true],
		["editor.type != 'customer'", false],
		['count == 3', true],
		['count > 2', true],
		['count > 3', false],
		['count >= 3', true],
		['count < 4', true],
		['count <= 2', false],
		['missing > 0', false],
		['editor.type > 1', false],
		['editor.dirty && !mobile', true],
		['mobile || editor.dirty', true],
		['mobile || missing', false],
		["editor.dirty && (mobile || editor.type == 'customer')", true],
		["!(editor.type == 'supplier')", true],
		['true', true],
		['false', false]
	])('%s → %s', (when, expected) => {
		expect(ctx.matches(when)).toBe(expected);
	});

	it('binds && tighter than ||', () => {
		expect(ctx.matches('editor.dirty || mobile && missing')).toBe(true);
		expect(ctx.matches('(editor.dirty || mobile) && missing')).toBe(false);
	});

	it('rejects malformed conditions instead of guessing', () => {
		for (const bad of ['a &&', '(a', 'a b', '== a', 'a ==', 'a $ b']) {
			expect(() => new ContextKeys().matches(bad), bad).toThrow(/when:/);
		}
	});

	it('never evaluates code', () => {
		expect(() => ctx.matches('process.exit(1)')).toThrow(/when:/);
	});

	it('tells listeners only about real changes', () => {
		const keys = new ContextKeys();
		const seen = vi.fn();
		const stop = keys.subscribe(seen);
		keys.set('a', 1);
		keys.set('a', 1);
		keys.set('a', undefined);
		expect(seen).toHaveBeenCalledTimes(2);
		stop();
		keys.set('a', 2);
		expect(seen).toHaveBeenCalledTimes(2);
	});
});

describe('commands', () => {
	const setup = () => {
		const ctx = new ContextKeys();
		return { ctx, commands: new CommandRegistry(ctx) };
	};

	it('runs a command and passes its arguments', async () => {
		const { commands } = setup();
		const run = vi.fn();
		commands.register({ id: 'a', title: 'A', run });
		expect(await commands.execute('a', 1, 'x')).toBe(true);
		expect(run).toHaveBeenCalledWith(1, 'x');
	});

	it('does nothing for unknown or disabled commands', async () => {
		const { ctx, commands } = setup();
		const run = vi.fn();
		commands.register({ id: 'a', title: 'A', when: 'ready', run });
		expect(await commands.execute('nope')).toBe(false);
		expect(await commands.execute('a')).toBe(false);
		ctx.set('ready', true);
		expect(await commands.execute('a')).toBe(true);
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('refuses a second command with the same id and can unregister', () => {
		const { commands } = setup();
		const dispose = commands.register({ id: 'a', title: 'A', run: () => {} });
		expect(() => commands.register({ id: 'a', title: 'B', run: () => {} })).toThrow(/already/);
		dispose();
		expect(commands.get('a')).toBeUndefined();
	});

	it('lists what applies, grouped by category then title', () => {
		const { ctx, commands } = setup();
		const run = () => {};
		commands.register({ id: 'z', title: 'Zed', category: 'B', run });
		commands.register({ id: 'y', title: 'Why', category: 'A', run });
		commands.register({ id: 'x', title: 'Ex', category: 'A', run });
		commands.register({ id: 'h', title: 'Hidden', when: 'show', run });
		expect(commands.available().map((c) => c.id)).toEqual(['x', 'y', 'z']);
		ctx.set('show', true);
		expect(commands.available()).toHaveLength(4);
	});

	it('waits for an async handler', async () => {
		const { commands } = setup();
		let done = false;
		commands.register({
			id: 'slow',
			title: 'Slow',
			run: async () => {
				await new Promise((resolve) => setTimeout(resolve, 5));
				done = true;
			}
		});
		await commands.execute('slow');
		expect(done).toBe(true);
	});
});

describe('keybindings', () => {
	it('parses modifiers, aliases and mod per platform', () => {
		expect(parseChord('mod+shift+p', false)).toMatchObject({ ctrl: true, shift: true, key: 'p' });
		expect(parseChord('mod+k', true)).toMatchObject({ meta: true, ctrl: false, key: 'k' });
		expect(parseChord('alt+Left', false)).toMatchObject({ alt: true, key: 'arrowleft' });
		expect(() => parseChord('ctrl+', false)).toThrow(/no key/);
	});

	it('matches exactly, so ctrl+k is not ctrl+shift+k', () => {
		const chord = parseChord('ctrl+k', false);
		expect(matches(chord, key({ key: 'k', ctrlKey: true }))).toBe(true);
		expect(matches(chord, key({ key: 'k', ctrlKey: true, shiftKey: true }))).toBe(false);
		expect(matches(chord, key({ key: 'k' }))).toBe(false);
	});

	it('reads Alt+letter from the physical key, because macOS types symbols', () => {
		const chord = parseChord('alt+t', true);
		expect(matches(chord, key({ key: '†', code: 'KeyT', altKey: true }))).toBe(true);
	});

	it('matches the key left of 1 by its place, whatever it types', () => {
		const chord = parseChord('mod+backquote', false);
		expect(matches(chord, key({ key: '`', code: 'Backquote', ctrlKey: true }))).toBe(true);
		expect(matches(chord, key({ key: '"', code: 'Backquote', ctrlKey: true }))).toBe(true);
		expect(matches(chord, key({ key: '"', code: 'Digit2', ctrlKey: true }))).toBe(false);
	});

	const setup = () => {
		const ctx = new ContextKeys();
		const commands = new CommandRegistry(ctx);
		return { ctx, commands, keys: new KeybindingService(commands, ctx, false) };
	};

	it('runs the command and takes the key', () => {
		const { commands, keys } = setup();
		const run = vi.fn();
		commands.register({ id: 'palette', title: 'Palette', run });
		keys.bind('ctrl+k', 'palette');
		const event = key({ key: 'k', ctrlKey: true });
		expect(keys.handle(event)).toBe(true);
		expect(event.defaultPrevented).toBe(true);
		expect(run).toHaveBeenCalledTimes(1);
	});

	it('leaves the key to the browser when the condition or command is off', () => {
		const { ctx, commands, keys } = setup();
		commands.register({ id: 'close', title: 'Close', when: 'editor.open', run: () => {} });
		keys.bind('alt+w', 'close');
		const event = key({ key: 'w', code: 'KeyW', altKey: true });
		expect(keys.handle(event)).toBe(false);
		expect(event.defaultPrevented).toBe(false);
		ctx.set('editor.open', true);
		expect(keys.handle(key({ key: 'w', code: 'KeyW', altKey: true }))).toBe(true);
	});

	it('lets the latest binding win and unbind restores nothing but removes', () => {
		const { commands, keys } = setup();
		const a = vi.fn();
		const b = vi.fn();
		commands.register({ id: 'a', title: 'A', run: a });
		commands.register({ id: 'b', title: 'B', run: b });
		keys.bind('ctrl+j', 'a');
		keys.bind('ctrl+j', 'b');
		expect(keys.conflicts()).toEqual([['a', 'b']]);
		keys.handle(key({ key: 'j', ctrlKey: true }));
		expect(b).toHaveBeenCalledTimes(1);
		expect(a).not.toHaveBeenCalled();
		keys.unbind('b');
		keys.handle(key({ key: 'j', ctrlKey: true }));
		expect(a).toHaveBeenCalledTimes(1);
		expect(keys.shortcutOf('a')).toBe('ctrl+j');
		expect(keys.shortcutOf('b')).toBeUndefined();
	});

	it('ignores keys already handled and IME composition', () => {
		const { commands, keys } = setup();
		const run = vi.fn();
		commands.register({ id: 'a', title: 'A', run });
		keys.bind('ctrl+j', 'a');
		const handled = key({ key: 'j', ctrlKey: true });
		handled.preventDefault();
		expect(keys.handle(handled)).toBe(false);
		expect(keys.handle(key({ key: 'j', ctrlKey: true, isComposing: true }))).toBe(false);
		expect(run).not.toHaveBeenCalled();
	});
});
