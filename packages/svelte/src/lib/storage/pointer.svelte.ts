import { MediaQuery } from 'svelte/reactivity';
import { deviceStorage } from './person';

const KEY = 'miral-pointer';
type Pointer = 'mouse' | 'touch';

// Computers with a touch screen, and those reached over a remote desktop, may say that nothing can
// hover while a mouse is in use. So what was last used counts, and it is kept: a page that only finds
// out when the mouse moves would show every row's buttons first and then take them away.
const kept = typeof document === 'undefined' ? null : deviceStorage.getItem(KEY);
let used = $state<Pointer | undefined>(kept === 'mouse' || kept === 'touch' ? kept : undefined);
const hover = new MediaQuery('(any-hover: hover)', true);
let watching = false;

function notice(event: PointerEvent) {
	const now = event.pointerType === 'touch' ? 'touch' : 'mouse';
	if (now === used) return;
	used = now;
	deviceStorage.setItem(KEY, now);
}

/** Starts noticing what is used, early: before the first table is on the screen. */
export function watchPointer(): void {
	if (watching || typeof window === 'undefined') return;
	watching = true;
	for (const type of ['pointerdown', 'pointerover'] as const)
		window.addEventListener(type, notice, { capture: true, passive: true });
}

/** Whether the person can point at something without pressing it. */
export const canHover = () => (used ? used === 'mouse' : hover.current);
