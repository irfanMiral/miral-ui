import { windowKeys, windowStorage } from '../storage/window';

export interface LayoutPrefs {
	menu: boolean;
	rail: boolean;
	status: boolean;
	/** Everything but the page is out of the way. */
	zen: boolean;
	/** The pages keep a reading width in the middle. */
	centered: boolean;
	/** The left panel stands at the right edge, the right panel moves to the left. */
	sidebarRight: boolean;
	/** How wide the bottom panel is under the pages. */
	panelAlign: 'left' | 'center' | 'right' | 'justify';
}

const DEFAULTS: LayoutPrefs = {
	menu: true,
	rail: true,
	status: true,
	zen: false,
	centered: false,
	sidebarRight: false,
	panelAlign: 'justify'
};

const ALIGNS = ['left', 'center', 'right', 'justify'];

function read(raw: string | undefined): LayoutPrefs {
	try {
		const saved = JSON.parse(raw ?? '{}') as Partial<LayoutPrefs> | null;
		return {
			menu: saved?.menu !== false,
			rail: saved?.rail !== false,
			status: saved?.status !== false,
			zen: saved?.zen === true,
			centered: saved?.centered === true,
			sidebarRight: saved?.sidebarRight === true,
			panelAlign: ALIGNS.includes(saved?.panelAlign as never)
				? (saved?.panelAlign as LayoutPrefs['panelAlign'])
				: 'justify'
		};
	} catch {
		return { ...DEFAULTS };
	}
}

/** Which parts of the window show, kept per app. `raw` is what was saved. */
export function createLayoutPrefs(id: string, raw: string | undefined) {
	const prefs = $state(read(raw));
	const save = () => windowStorage.setItem(windowKeys(id).bars, JSON.stringify(prefs));
	return {
		prefs,
		toggle: (bar: 'menu' | 'rail' | 'status' | 'zen' | 'centered') => {
			prefs[bar] = !prefs[bar];
			save();
		},
		set: <K extends keyof LayoutPrefs>(key: K, value: LayoutPrefs[K]) => {
			prefs[key] = value;
			save();
		},
		reset: () => {
			Object.assign(prefs, DEFAULTS);
			save();
		}
	};
}
