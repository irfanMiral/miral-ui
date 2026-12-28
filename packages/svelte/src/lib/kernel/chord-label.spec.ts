import { describe, expect, it } from 'vitest';
import { chordLabel } from './chord-label';

describe('chordLabel', () => {
	it('spells modifiers for the platform', () => {
		expect(chordLabel('mod+shift+p', false)).toBe('Ctrl+Shift+P');
		expect(chordLabel('mod+shift+p', true)).toBe('⌘⇧P');
		expect(chordLabel('alt+right', false)).toBe('Alt+→');
	});
});
