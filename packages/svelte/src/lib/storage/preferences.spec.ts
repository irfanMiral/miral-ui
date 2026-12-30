import { describe, expect, it } from 'vitest';
import { asDensity, asFont, asTextSize, asTheme, densityFor, readPreference } from './preferences';

describe('preferences', () => {
	it('gives each person their own choice, and a guest nothing of theirs', () => {
		const cookies = 'miral-mode.ada=dark; miral-mode.bob=light; miral-mode=dark';
		expect(readPreference('miral-mode', `${cookies}; miral-person=ada`)).toBe('dark');
		expect(readPreference('miral-mode', `${cookies}; miral-person=bob`)).toBe('light');
		expect(readPreference('miral-mode', cookies)).toBeUndefined();
		expect(readPreference('miral-mode', null)).toBeUndefined();
	});

	it('follows the system unless light or dark was chosen', () => {
		expect(asTheme('dark')).toBe('dark');
		expect(asTheme('auto')).toBe('auto');
		expect(asTheme('<script>')).toBe('dark');
		expect(asTheme(undefined)).toBe('dark');
	});
});

describe('asDensity', () => {
	it("takes a saved density, and the app's own for anything else", () => {
		expect(asDensity('touch')).toBe('touch');
		expect(asDensity(undefined)).toBe('compact');
		expect(asDensity('<script>', 'comfortable')).toBe('comfortable');
	});
});

describe('densityFor', () => {
	it('gives a phone the touch layout whatever was saved for desktop', () => {
		expect(densityFor('compact', true)).toBe('touch');
		expect(densityFor('comfortable', false)).toBe('comfortable');
		expect(densityFor(undefined, false)).toBe('compact');
	});
});

describe('font and text size', () => {
	it('takes only known choices and falls back to the defaults', () => {
		expect(asFont('serif')).toBe('serif');
		expect(asFont('system')).toBe('system');
		expect(asFont('<script>')).toBe('default');
		expect(asTextSize('large')).toBe('large');
		expect(asTextSize('huge')).toBe('default');
	});
});
