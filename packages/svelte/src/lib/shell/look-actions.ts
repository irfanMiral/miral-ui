import LanguagesIcon from '@lucide/svelte/icons/languages';
import Rows3Icon from '@lucide/svelte/icons/rows-3';
import TypeIcon from '@lucide/svelte/icons/type';
import ALargeSmallIcon from '@lucide/svelte/icons/a-large-small';
import SunMoonIcon from '@lucide/svelte/icons/sun-moon';
import { appearance } from '../storage/appearance.svelte';
import type { Density, FontChoice, TextSize, ThemeChoice } from '../storage/preferences';
import type { AppLanguage, LookMessages } from './app-types';
import type { MenuAction } from './types';

/** A language in its own name: `Türkçe` for `tr`. */
function ownName(language: string) {
	const name = new Intl.DisplayNames([language], { type: 'language' }).of(language) ?? language;
	return name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
}

export const themeAction = (m: LookMessages): MenuAction => ({
	id: 'theme',
	label: m.theme(),
	icon: SunMoonIcon,
	value: appearance.theme,
	choices: [
		{ value: 'auto', label: m.theme_auto() },
		{ value: 'light', label: m.theme_light() },
		{ value: 'dark', label: m.theme_dark() }
	],
	choose: (choice) => (appearance.theme = choice as ThemeChoice)
});

export const densityAction = (m: LookMessages): MenuAction => ({
	id: 'density',
	label: m.density(),
	icon: Rows3Icon,
	value: appearance.density,
	choices: [
		{ value: 'compact', label: m.density_compact() },
		{ value: 'comfortable', label: m.density_comfortable() },
		{ value: 'touch', label: m.density_touch() }
	],
	choose: (choice) => (appearance.density = choice as Density)
});

export const fontAction = (m: LookMessages): MenuAction => ({
	id: 'font',
	label: m.font(),
	icon: TypeIcon,
	value: appearance.font,
	choices: [
		{ value: 'default', label: m.font_default() },
		{ value: 'inter', label: m.font_inter() },
		{ value: 'system', label: m.font_system() },
		{ value: 'serif', label: m.font_serif() }
	],
	choose: (choice) => (appearance.font = choice as FontChoice)
});

export const textSizeAction = (m: LookMessages): MenuAction => ({
	id: 'textSize',
	label: m.text_size(),
	icon: ALargeSmallIcon,
	value: appearance.textSize,
	choices: [
		{ value: 'small', label: m.text_size_small() },
		{ value: 'default', label: m.text_size_default() },
		{ value: 'large', label: m.text_size_large() },
		{ value: 'xlarge', label: m.text_size_xlarge() }
	],
	choose: (choice) => (appearance.textSize = choice as TextSize)
});

export const languageAction = (m: LookMessages, language: AppLanguage): MenuAction => ({
	id: 'language',
	label: m.language(),
	icon: LanguagesIcon,
	value: language.current,
	choices: language.all.map((one) => ({ value: one, label: ownName(one) })),
	choose: language.choose
});
