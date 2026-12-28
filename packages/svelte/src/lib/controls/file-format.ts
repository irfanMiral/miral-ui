import FileArchiveIcon from '@lucide/svelte/icons/file-archive';
import FileIcon from '@lucide/svelte/icons/file';
import FileTextIcon from '@lucide/svelte/icons/file-text';
import ImageIcon from '@lucide/svelte/icons/image';
import MusicIcon from '@lucide/svelte/icons/music';
import VideoIcon from '@lucide/svelte/icons/video';
import type { FileKind } from './file-types';

export const kindIcon = {
	image: ImageIcon,
	document: FileTextIcon,
	video: VideoIcon,
	audio: MusicIcon,
	archive: FileArchiveIcon,
	other: FileIcon
} satisfies Record<FileKind, unknown>;

/** The language the app declares on the page, else the browser's. */
const appLocale = () =>
	(typeof document === 'undefined' ? '' : document.documentElement.lang) || undefined;

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/** Bytes in the largest unit that keeps the figure under 1000, written for the person's language. */
export function formatSize(bytes: number): string {
	let value = bytes;
	let unit = 0;
	while (value >= 1000 && unit < UNITS.length - 1) {
		value /= 1000;
		unit++;
	}
	return new Intl.NumberFormat(appLocale(), {
		style: 'unit',
		unit: UNITS[unit],
		unitDisplay: 'short',
		maximumFractionDigits: unit === 0 ? 0 : 1
	}).format(value);
}

export const formatDate = (iso: string) =>
	new Intl.DateTimeFormat(appLocale(), { dateStyle: 'medium' }).format(new Date(iso));

/** When every token in `accept` belongs to one media kind, returns that kind. */
export function kindFromAccept(accept?: string): FileKind | undefined {
	if (!accept) return undefined;
	const parts = accept
		.split(',')
		.map((part) => part.trim().toLowerCase())
		.filter(Boolean);
	if (parts.length === 0) return undefined;
	const seen = new Set<FileKind>();
	for (const part of parts) {
		if (part.startsWith('image/')) seen.add('image');
		else if (part.startsWith('video/')) seen.add('video');
		else if (part.startsWith('audio/')) seen.add('audio');
		else return undefined;
	}
	return seen.size === 1 ? [...seen][0] : undefined;
}
