import type { Handle } from '@sveltejs/kit/hooks';
import { asDensity, asTheme, DENSITY, readPreference, THEME } from './lib/storage/preferences';
import { asPalette, PALETTE } from './showcase/palette';

/** Writes the chosen look on `<html>`, so the first paint has it. */
export const handle: Handle = ({ event, resolve }) => {
	const saved = (name: string) => readPreference(name, event.request.headers.get('cookie'));
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html
				.replace('%theme%', asTheme(saved(THEME)))
				.replace('%density%', asDensity(saved(DENSITY)))
				.replace('%palette%', asPalette(saved(PALETTE)))
	});
};
