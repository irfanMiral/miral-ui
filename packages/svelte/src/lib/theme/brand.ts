/**
 * White label branding. A customer supplies a primary colour; the rest of the palette
 * stays on the design tokens. `brandStyle` returns CSS custom properties to put on a wrapper
 * element (`style=...`), so the whole subtree is rebranded without a rebuild.
 */

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Normalise `#abc` or `#aabbcc` to `#aabbcc`, or return null when it is not a hex colour. */
export function normalizeHex(input: string): string | null {
	const value = input.trim();
	if (!HEX.test(value)) return null;
	if (value.length === 4) {
		const [, r, g, b] = value;
		return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
	}
	return value.toLowerCase();
}

function channel(hex: string, start: number): number {
	const v = parseInt(hex.slice(start, start + 2), 16) / 255;
	return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a normalised hex colour. */
export function luminance(hex: string): number {
	return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

/** Dark or light ink, whichever is more readable on the given background. Never pure black or white. */
export function readableOn(hex: string): '#0b1020' | '#f8fafc' {
	return luminance(hex) > 0.179 ? '#0b1020' : '#f8fafc';
}

export interface Brand {
	/** Primary brand colour as hex. Invalid values are ignored, the default theme stays. */
	primary?: string;
}

/** CSS custom properties for a brand, as an inline style string. Empty when nothing is valid. */
export function brandStyle(brand: Brand): string {
	const primary = brand.primary ? normalizeHex(brand.primary) : null;
	if (!primary) return '';
	return `--miral-primary:${primary};--miral-primary-foreground:${readableOn(primary)};--miral-ring:${primary};`;
}
