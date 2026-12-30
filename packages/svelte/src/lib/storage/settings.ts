import { changed, onChanged, settled, unsentIn } from './outbox';
import { cookieValue, deviceStorage, keepCookie, owned, personChanged, personIn } from './person';
import { DENSITY, FONT, LANGUAGE, PREFERENCE, TEXT_SIZE, THEME } from './preferences';

/**
 * Settings follow a person to every computer: the account has them, and this browser keeps a copy
 * to start from. What belongs to one screen, such as open tabs and panel sizes, stays in
 * `deviceStorage`.
 */
export type Settings = Record<string, string>;
/** Sends changed settings to the account. An empty value means the choice was taken back. */
export type SaveSettings = (changes: Settings) => Promise<unknown>;

const WAIT = 1000;
const LONGEST = 16_000;
/** Together below the 64 KB a browser still sends while a page closes. */
const ROOM = 20_000;
const MOST = 50;

let inAccount: Set<string> | undefined;
let save: SaveSettings | undefined;
let sending = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const readers = new Set<() => void>();

/** `localStorage` for one person's settings, kept in their account too when the app has one. */
export const personalStorage = {
	getItem(key: string): string | null {
		const value = deviceStorage.getItem(key);
		// Chosen before the account kept settings.
		if (value !== null && inAccount && !inAccount.has(key)) {
			inAccount.add(key);
			changed(key);
		}
		return value;
	},
	setItem(key: string, value: string): void {
		if (deviceStorage.getItem(key) === value) return;
		deviceStorage.setItem(key, value);
		changed(key);
	},
	removeItem(key: string): void {
		deviceStorage.removeItem(key);
		changed(key);
	}
};

/** Runs now and again when the account's settings have arrived, for a value held in memory. */
export function onSettings(read: () => void) {
	read();
	readers.add(read);
}

/** Reads the values held in memory again, once a guest became a person. */
export const readSettings = () => readers.forEach((again) => again());

const isPreference = (name: string) => name.startsWith(PREFERENCE);
const cookieOf = (name: string) => name.slice(PREFERENCE.length);

const read = (name: string) =>
	(isPreference(name)
		? cookieValue(owned(cookieOf(name)), document.cookie)
		: deviceStorage.getItem(name)) ?? '';

function take(settings: Settings) {
	const mine = new Set(unsentIn(document.cookie));
	for (const [name, value] of Object.entries(settings)) {
		if (mine.has(name) || read(name) === value) continue;
		if (isPreference(name)) keepCookie(cookieOf(name), value);
		else if (value) deviceStorage.setItem(name, value);
		else deviceStorage.removeItem(name);
	}
}

/**
 * For the server, before the first paint: the cookies this browser lacks or has an older value of.
 * Set them, readable by scripts; when `LANGUAGE` is among them, load the page again.
 */
export function newerPreferences(
	settings: Settings | null | undefined,
	cookies: string | null | undefined
) {
	const mine = unsentIn(cookies);
	const person = personIn(cookies);
	return Object.entries(settings ?? {})
		.filter(([name]) => isPreference(name) && !mine.includes(name))
		.map(([name, value]) => ({
			setting: cookieOf(name),
			name: owned(cookieOf(name), person),
			value
		}))
		.filter(({ name, value }) => (cookieValue(name, cookies) ?? '') !== value);
}

function nextChanges(): Settings {
	const changes: Settings = {};
	const tooLong: string[] = [];
	let room = ROOM;
	for (const name of unsentIn(document.cookie).slice(0, MOST)) {
		const value = read(name);
		if (value.length > LONGEST) tooLong.push(name);
		else if (value.length <= room) {
			changes[name] = value;
			room -= value.length;
		}
	}
	if (tooLong.length) settled(tooLong);
	return changes;
}

async function send() {
	clearTimeout(timer);
	// Never one person's choices into the account of the next.
	if (!save || sending || personChanged()) return;
	const changes = nextChanges();
	if (!Object.keys(changes).length) return;
	sending = true;
	try {
		await save(changes);
		settled(Object.keys(changes).filter((name) => read(name) === changes[name]));
	} catch {
		// Offline, perhaps. They stay on the list, and go with the next change or the next page load.
		return;
	} finally {
		sending = false;
	}
	if (unsentIn(document.cookie).length) later();
}

function later() {
	clearTimeout(timer);
	timer = setTimeout(() => void send(), WAIT);
}

/** Takes over what the account has and sends every later change to it. Returns how to stop. */
export function syncSettings(settings: Settings, saveChanges: SaveSettings) {
	save = saveChanges;
	onChanged(later);
	take(settings);
	inAccount = new Set(Object.keys(settings));
	for (const name of [THEME, DENSITY, LANGUAGE, FONT, TEXT_SIZE].map((one) => PREFERENCE + one))
		if (!inAccount.has(name) && read(name)) changed(name);
	readSettings();
	if (unsentIn(document.cookie).length) later();

	const leave = () => void send();
	window.addEventListener('pagehide', leave);
	return () => {
		window.removeEventListener('pagehide', leave);
		clearTimeout(timer);
		onChanged(undefined);
		save = inAccount = undefined;
	};
}
