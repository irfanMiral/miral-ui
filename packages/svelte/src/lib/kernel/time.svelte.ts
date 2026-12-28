/* eslint-disable svelte/prefer-svelte-reactivity -- the dates here are made, formatted and dropped */
import { onSettings, personalStorage } from '../storage/settings';

const KEY = 'miral-timezone';

/** The time zone this person's own device is in. */
export const deviceZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

const valid = (zone: string): boolean => {
	try {
		new Intl.DateTimeFormat(undefined, { timeZone: zone });
		return true;
	} catch {
		return false;
	}
};

function load(): string {
	const saved = personalStorage.getItem(KEY);
	return saved && valid(saved) ? saved : '';
}

/** The zone the person picked, or empty to follow the device. The API stores and sends UTC only;
 *  this is the one place that decides how a moment is shown. */
let chosen = $state('');
onSettings(() => (chosen = load()));

export const timeZone = (): string => chosen || deviceZone();
export const isZoneChosen = (): boolean => chosen !== '';

export function setTimeZone(zone: string) {
	chosen = zone && valid(zone) ? zone : '';
	if (chosen) personalStorage.setItem(KEY, chosen);
	else personalStorage.removeItem(KEY);
}

export const zoneNames = (): string[] => {
	const list = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] })
		.supportedValuesOf;
	return list ? list('timeZone') : [deviceZone()];
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A calendar day (`2026-12-21`) has no zone, so it is never shifted. A moment is shown in the
 *  person's zone. Empty or unreadable input gives `-`. */
export function formatDate(value: string | null | undefined, locale?: string): string {
	if (!value) return '-';
	const day = DAY.test(value);
	const at = new Date(day ? `${value}T00:00:00Z` : value);
	if (Number.isNaN(at.getTime())) return '-';
	return new Intl.DateTimeFormat(locale, {
		dateStyle: 'medium',
		timeZone: day ? 'UTC' : timeZone()
	}).format(at);
}

/** The calendar day (`YYYY-MM-DD`) a moment falls on in the person's zone, for date inputs. */
export function dayInZone(value: string | null | undefined): string {
	if (!value) return '';
	const at = new Date(value);
	if (Number.isNaN(at.getTime())) return '';
	return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone() }).format(at);
}

const offsetMs = (zone: string, at: number): number => {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	}).formatToParts(new Date(at));
	const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
	return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')) - at;
};

/** The UTC moment a day starts (or ends) at in the person's zone, for sending to the API. */
export function zonedDayToUtc(day: string, end = false): string | null {
	if (!DAY.test(day)) return null;
	const zone = timeZone();
	const wall = Date.parse(`${day}T${end ? '23:59:59' : '00:00:00'}Z`);
	let at = wall - offsetMs(zone, wall);
	at = wall - offsetMs(zone, at);
	return new Date(at).toISOString().replace('.000Z', 'Z');
}

export function formatDateTime(value: string | null | undefined, locale?: string): string {
	if (!value) return '-';
	const at = new Date(value);
	if (Number.isNaN(at.getTime())) return '-';
	return new Intl.DateTimeFormat(locale, {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: timeZone()
	}).format(at);
}

export function formatTime(value: string | null | undefined, locale?: string): string {
	if (!value) return '-';
	const at = new Date(value);
	if (Number.isNaN(at.getTime())) return '-';
	return new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: timeZone() }).format(at);
}
