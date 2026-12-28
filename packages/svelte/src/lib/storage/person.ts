/**
 * Everything kept on a device belongs to the person who is signed in, so two people on one computer
 * never see each other's tabs, filters or drafts. The app's server says who that is in a cookie of
 * its own address. The cookie grants nothing: it only names what is read and written here.
 */
export const PERSON = 'miral-person';
const GUEST = 'guest';

/** One value from a `Cookie` header or `document.cookie`. */
export function cookieValue(name: string, cookies: string | null | undefined) {
	const found = cookies
		?.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${name}=`));
	try {
		return found && decodeURIComponent(found.slice(name.length + 1));
	} catch {
		// Not one of ours: a stray `%` must not fail the whole page.
		return undefined;
	}
}

export const personIn = (cookies: string | null | undefined) =>
	cookieValue(PERSON, cookies)?.replace(/[^\w-]/g, '') || GUEST;

// Held for as long as the page lives: work begun by one person is never saved as another's, even
// when somebody else signs in from a second browser tab. Only a guest becomes a person in place.
let here = typeof document === 'undefined' ? GUEST : personIn(document.cookie);

/** The name a value has in storage for one person: the one of this page unless told otherwise. */
export const owned = (name: string, person = here) => `${name}.${person}`;

/** Somebody else signed in, or this person signed out, while the page was open. */
export const personChanged = () => personIn(document.cookie) !== here;

/** The guest of this page signed in: from now on it reads and writes as that person. False when the
 *  page belonged to somebody else, whose work is still in its memory. */
export function welcomePerson(): boolean {
	if (here === GUEST) here = personIn(document.cookie);
	return !personChanged();
}

/** A cookie of this person. Without a `domain` it stays with the one address that set it. */
export function keepCookie(name: string, value: string): void {
	const secure = location.protocol === 'https:' ? '; secure' : '';
	const age = value ? 31536000 : 0;
	document.cookie = `${owned(name)}=${encodeURIComponent(value)}; path=/; max-age=${age}; samesite=lax${secure}`;
}

/** `localStorage` for one person on this device. A blocked or full storage never breaks the page. */
export const deviceStorage = {
	getItem(key: string): string | null {
		try {
			return localStorage.getItem(owned(key));
		} catch {
			return null;
		}
	},
	setItem(key: string, value: string): void {
		try {
			localStorage.setItem(owned(key), value);
		} catch {
			// The value then lasts until the page closes.
		}
	},
	removeItem(key: string): void {
		try {
			localStorage.removeItem(owned(key));
		} catch {
			// Nothing was kept.
		}
	}
};
