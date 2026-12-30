import { changed } from './outbox';
import { cookieValue, keepCookie, owned, personIn } from './person';

/**
 * What one person chose in one app: light or dark, the density and the language.
 * Kept in cookies, so the server draws the first paint right. Never for anything secret.
 */
export const THEME = 'miral-mode';
export const DENSITY = 'miral-density';
export const LANGUAGE = 'miral-language';
/** The width below which the layout is the phone's: touch density always applies there. */
export const PHONE_QUERY = '(max-width: 767px)';
export const FONT = 'miral-font';
export const TEXT_SIZE = 'miral-text-size';

/** Marks the settings of an account that live in a cookie here. */
export const PREFERENCE = 'first:';

export type ThemeChoice = 'auto' | 'light' | 'dark';
export type Density = 'compact' | 'comfortable' | 'touch';
export type FontChoice = 'default' | 'inter' | 'system' | 'serif';
export type TextSize = 'default' | 'small' | 'large' | 'xlarge';

/** What the person of this request, or of this page, chose. */
export const readPreference = (name: string, cookies: string | null | undefined) =>
	cookieValue(owned(name, personIn(cookies)), cookies);

/** A saved value as a theme; `auto` follows the system; a person who never chose gets the dark charcoal look. */
export const asTheme = (saved: string | undefined): ThemeChoice =>
	saved === 'light' || saved === 'auto' ? saved : 'dark';

/** A saved value as a density. A person who never chose has the app's own. */
export const asDensity = (saved: string | undefined, own: Density = 'compact'): Density =>
	saved === 'compact' || saved === 'comfortable' || saved === 'touch' ? saved : own;

/** The density in force: a phone always gets touch, whatever was saved on a desktop. */
export const densityFor = (
	saved: string | undefined,
	phone: boolean,
	own: Density = 'compact'
): Density => (phone ? 'touch' : asDensity(saved, own));

/** A saved font choice; the app's own font until the person chooses another. */
export const asFont = (saved: string | undefined): FontChoice =>
	saved === 'inter' || saved === 'system' || saved === 'serif' ? saved : 'default';

/** A saved text size; the default working size until the person chooses another. */
export const asTextSize = (saved: string | undefined): TextSize =>
	saved === 'small' || saved === 'large' || saved === 'xlarge' ? saved : 'default';

export function savePreference(name: string, value: string): void {
	if (cookieValue(owned(name), document.cookie) === value) return;
	keepCookie(name, value);
	changed(PREFERENCE + name);
}
