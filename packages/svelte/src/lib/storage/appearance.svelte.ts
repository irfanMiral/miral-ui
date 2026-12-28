import {
	asDensity,
	asTheme,
	DENSITY,
	readPreference,
	savePreference,
	THEME,
	type Density,
	type ThemeChoice
} from './preferences';

let theme = $state<ThemeChoice>('dark');
let density = $state<Density>('compact');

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
	/** Takes over what is saved, such as a choice made in another tab of the browser. */
	read() {
		const { dataset } = document.documentElement;
		theme = asTheme(readPreference(THEME, document.cookie));
		density = asDensity(readPreference(DENSITY, document.cookie), asDensity(dataset.density));
		dataset.theme = theme;
		dataset.density = density;
	}
};
