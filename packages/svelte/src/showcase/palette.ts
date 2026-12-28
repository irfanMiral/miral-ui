export const PALETTE = 'miral-showcase-palette';
export const palettes = ['ember', 'indigo', 'teal', 'forest', 'plum', 'ink'];

export const asPalette = (saved: string | undefined) =>
	palettes.find((palette) => palette === saved) ?? 'ember';
