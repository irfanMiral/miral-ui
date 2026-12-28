import { cookieValue, keepCookie, owned, personIn } from './person';

/**
 * The names of settings that changed here and have not reached the person's account yet. A cookie, so
 * the server knows as well: it must not put an older value back when the page loads again at once.
 * Only names, separated by spaces; the value is read when it is sent.
 */
const UNSENT = 'miral-unsent';

let wake: (() => void) | undefined;

export const unsentIn = (cookies: string | null | undefined): string[] =>
	(cookieValue(owned(UNSENT, personIn(cookies)), cookies) ?? '').split(' ').filter(Boolean);

const write = (names: string[]) => keepCookie(UNSENT, names.join(' '));

/** This setting has a new value. Without an account to keep it in, nothing happens. */
export function changed(name: string) {
	if (!wake) return;
	const names = unsentIn(document.cookie);
	if (!names.includes(name)) write([...names, name]);
	wake();
}

export function settled(done: string[]) {
	write(unsentIn(document.cookie).filter((name) => !done.includes(name)));
}

/** Calls back after every change, from now on. */
export function onChanged(callback: (() => void) | undefined) {
	wake = callback;
}
