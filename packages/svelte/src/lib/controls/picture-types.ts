import type { FileLabels, FileSource } from './file-types';

/** A picture somebody can take. */
export interface PictureOption {
	/** Its address, which is what the field keeps. */
	src: string;
	/** The address of a small one to show in the list. */
	small?: string;
	name: string;
}

/** Where a picture field finds pictures and puts new ones. */
export interface PictureSource {
	/** The pictures for what was typed; nothing typed asks for the latest ones. */
	search: (query: string, signal: AbortSignal) => Promise<PictureOption[]>;
	/** Stores a file and answers with its address. */
	upload: (file: File) => Promise<string>;
	/** Turns whatever `search` or `upload` threw into words for the person. */
	errorText: (error: unknown) => string;
	/** Accepted types, as in the `accept` attribute. */
	accept?: string;
	labels: PictureLabels;
}

export interface PictureLabels {
	/** "Choose a picture": the button of an empty field and the title of the dialog. */
	choose: string;
	change: string;
	remove: string;
	upload: string;
	uploading: string;
	search: string;
	/** Shown when nothing matches. */
	empty: string;
	/** Names the field for the address of a picture kept elsewhere. */
	address: string;
	apply: string;
	close: string;
}

/** A source with folders: the dialog of the field then opens a file manager and takes a file's address. */
export type PictureFileSource = FileSource & {
	labels: FileLabels & Partial<Pick<PictureLabels, 'choose' | 'change'>>;
};

/** The words of `PictureAdd`. */
export interface PictureAddLabels {
	/** The one button, "Add", which also names the drop area. */
	add: string;
	/** What the drop area says, like "Drop files here or press Add". */
	drop: string;
	upload: string;
	fromFiles: string;
	byLink: string;
	/** Names the field for an address. */
	address: string;
	apply: string;
	close: string;
}
