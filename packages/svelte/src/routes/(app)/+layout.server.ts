import { savedWindow } from '../../lib/storage/window';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ request }) => ({
	window: savedWindow('showcase', request.headers)
});
