import {
	asDensity,
	asFont,
	asTextSize,
	asTheme,
	DENSITY,
	FONT,
	PHONE_QUERY,
	readPreference,
	savePreference,
	TEXT_SIZE,
	THEME,
	type Density,
	type FontChoice,
	type TextSize,
	type ThemeChoice
} from './preferences';

let theme = $state<ThemeChoice>('dark');
let density = $state<Density>('compact');
let font = $state<FontChoice>('default');
let textSize = $state<TextSize>('default');

/** The look this page has now. It lives on `<html>`, where the server writes it for the first paint. */
export const appearance = {
	get theme() {
		return theme;
	},
	set theme(choice: ThemeChoice) {
		savePreference(THEME, choice);
		this.read();
	},
	get density() {
		return density;
	},
	set density(choice: Density) {
		savePreference(DENSITY, choice);
		this.read();
	},
	get font() {
		return font;
	},
	set font(choice: FontChoice) {
		savePreference(FONT, choice);
		this.read();
	},
	get textSize() {
		return textSize;
	},
	set textSize(choice: TextSize) {
		savePreference(TEXT_SIZE, choice);
		this.read();
	},
	/** Takes over what is saved, such as a choice made in another tab of the browser. */
	read() {
		const { dataset } = document.documentElement;
		theme = asTheme(readPreference(THEME, document.cookie));
		density = asDensity(readPreference(DENSITY, document.cookie), asDensity(dataset.density));
		font = asFont(readPreference(FONT, document.cookie));
		textSize = asTextSize(readPreference(TEXT_SIZE, document.cookie));
		dataset.theme = theme;
		// A phone works by touch: its density is touch while the phone layout is on, and the saved
		// choice stays as it is (in the cookie, the account and `appearance.density`).
		const phone = typeof window !== 'undefined' && window.matchMedia(PHONE_QUERY).matches;
		dataset.density = phone ? 'touch' : density;
		dataset.font = font;
		dataset.textSize = textSize;
	}
};
