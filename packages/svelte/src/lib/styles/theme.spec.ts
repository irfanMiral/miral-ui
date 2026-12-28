import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

const colours = [
	...css.matchAll(/--miral-([\w-]+):\s*light-dark\(\s*(oklch\(.*\)),\s*(oklch\(.*\))\s*\);/g)
];
const light = Object.fromEntries(colours.map(([, name, value]) => [name, value]));
const dark = Object.fromEntries(colours.map(([, name, , value]) => [name, value]));

/** Lightness of a neutral or status token. */
const l = (tokens: Record<string, string>, name: string) =>
	Number(/^oklch\(([\d.]+) /.exec(tokens[name])?.[1]);
/** WCAG contrast from OKLab lightness; chroma of these tokens is low enough to leave it out. */
function contrast(tokens: Record<string, string>, a: string, b: string) {
	const [hi, lo] = [l(tokens, a), l(tokens, b)].map((v) => v ** 3).sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

describe.each([
	['light', light],
	['dark', dark]
])('the %s theme', (_, tokens) => {
	// Things that lie next to or on each other.
	it.each([
		['muted', 'surface'], // a tab strip and its active tab
		['muted', 'raised'], // a record page and its cards
		['background', 'surface'] // the rail and the editor
	])('keeps %s and %s apart', (a, b) => {
		expect(Math.abs(l(tokens, a) - l(tokens, b))).toBeGreaterThanOrEqual(0.045);
	});

	it.each(['background', 'surface', 'raised', 'muted'])('has readable text on %s', (ground) => {
		expect(contrast(tokens, 'foreground', ground)).toBeGreaterThanOrEqual(7);
		expect(contrast(tokens, 'muted-foreground', ground)).toBeGreaterThanOrEqual(4.5);
	});

	it('draws control edges at 3:1', () => {
		expect(contrast(tokens, 'control-border', 'surface')).toBeGreaterThanOrEqual(3);
	});
});

describe('the light theme', () => {
	it.each(['background', 'surface', 'raised', 'muted'])('has no pure white: %s', (ground) => {
		const chroma = Number(/^oklch\([\d.]+ ([\d.]+)/.exec(light[ground])?.[1]);
		expect(l(light, ground)).toBeLessThanOrEqual(0.975);
		expect(chroma).toBeGreaterThanOrEqual(0.008);
	});
});

describe('the dark theme', () => {
	it('is charcoal: the page is the darkest ground, never black, and cards stand lighter', () => {
		expect(l(dark, 'background')).toBeGreaterThanOrEqual(0.15);
		expect(l(dark, 'background')).toBeLessThanOrEqual(0.21);
		expect(l(dark, 'surface')).toBeLessThanOrEqual(0.3);
		expect(l(dark, 'surface')).toBeGreaterThan(l(dark, 'background'));
	});
});
