import { changed } from './outbox';
import { cookieValue, keepCookie, owned, personIn } from './person';

/**
 * What one person chose in one app: light or dark, the density and the language.
 * Kept in cookies, so the server draws the first paint right. Never for anything secret.
 */
export const THEME = 'miral-mode';
export const DENSITY = 'miral-density';
export const LANGUAGE = 'miral-language';

/** Marks the settings of an account that live in a cookie here. */
export const PREFERENCE = 'first:';

export type ThemeChoice = 'auto' | 'light' | 'dark';
export type Density = 'compact' | 'comfortable' | 'touch';

/** What the person of this request, or of this page, chose. */
export const readPreference = (name: string, cookies: string | null | undefined) =>
	cookieValue(owned(name, personIn(cookies)), cookies);

/** A saved value as a theme; `auto` follows the system; a person who never chose gets the dark charcoal look. */
export const asTheme = (saved: string | undefined): ThemeChoice =>
	saved === 'light' || saved === 'auto' ? saved : 'dark';

/** A saved value as a density. A person who never chose has the app's own. */
export const asDensity = (saved: string | undefined, own: Density = 'compact'): Density =>
	saved === 'compact' || saved === 'comfortable' || saved === 'touch' ? saved : own;

export function savePreference(name: string, value: string): void {
	if (cookieValue(owned(name), document.cookie) === value) return;
	keepCookie(name, value);
	changed(PREFERENCE + name);
}
