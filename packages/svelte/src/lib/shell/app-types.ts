import type { Settings } from '../storage/settings';
import type { SavedWindow } from '../storage/window';
import type { ShellMessages } from './shell-labels';

/** The words for how the app looks. */
export interface LookMessages {
	theme: () => string;
	theme_auto: () => string;
	theme_light: () => string;
	theme_dark: () => string;
	density: () => string;
	density_compact: () => string;
	density_comfortable: () => string;
	density_touch: () => string;
	font: () => string;
	font_default: () => string;
	font_inter: () => string;
	font_system: () => string;
	font_serif: () => string;
	text_size: () => string;
	text_size_small: () => string;
	text_size_default: () => string;
	text_size_large: () => string;
	text_size_xlarge: () => string;
	language: () => string;
}

/** The words the frame adds to the shell's own. */
export interface AppMessages extends ShellMessages, LookMessages {
	account_title: () => string;
	sign_out: () => string;
}

/** The app's languages, the one in use, and how to change it. */
export interface AppLanguage {
	all: readonly string[];
	current: string;
	choose: (language: string) => void;
}

export interface AppSession {
	user?: {
		display_name?: string | null;
		email: string;
		/** What the person chose in this app, as their account has it. See `saveSettings`. */
		settings?: Settings | null;
	} | null;
	/** How the person left the window: `savedWindow(id, request.headers)` on the server. */
	window?: SavedWindow;
}

export interface AppRouter {
	/** Path and query of the page in front. */
	url: string;
	goto: (url: string) => void;
	/** Runs the callback after every navigation, and once when the app starts. */
	afterNavigate: (callback: () => void) => void;
}
