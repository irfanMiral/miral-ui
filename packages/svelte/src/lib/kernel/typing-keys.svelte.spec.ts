import { expect, it } from 'vitest';
import { CommandRegistry } from './commands';
import { ContextKeys } from './context';
import { KeybindingService } from './keybindings';

function press(isMac: boolean, chord: string, from: string, init: KeyboardEventInit) {
	const context = new ContextKeys();
	const commands = new CommandRegistry(context);
	let ran = false;
	commands.register({ id: 'it', title: 'It', run: () => void (ran = true) });
	const keys = new KeybindingService(commands, context, isMac);
	keys.bind(chord, 'it');
	const el = document.body.appendChild(document.createElement(from));
	el.addEventListener('keydown', (event) => keys.handle(event));
	el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
	el.remove();
	return ran;
}

it('leaves the keys that write to a field, and keeps the others working in it', () => {
	const word = { key: 'ArrowLeft', altKey: true };
	expect(press(true, 'alt+left', 'input', word)).toBe(false);
	expect(press(true, 'alt+left', 'button', word)).toBe(true);
	expect(press(true, 'alt+w', 'textarea', { key: '∑', code: 'KeyW', altKey: true })).toBe(false);
	expect(press(false, 'alt+w', 'textarea', { key: 'w', code: 'KeyW', altKey: true })).toBe(true);
	expect(press(true, 'mod+k', 'input', { key: 'k', metaKey: true })).toBe(true);
	expect(press(true, 'alt+pagedown', 'input', { key: 'PageDown', altKey: true })).toBe(true);
});
