/** Lets a part of a record page put a control of its own, like a language choice, in the page's head. */
import { getContext, setContext, type Snippet } from 'svelte';

const KEY = Symbol('miral-head-tools');

export class HeadSlot {
	content = $state.raw<Snippet>();
}

export function setHeadSlot(): HeadSlot {
	return setContext(KEY, new HeadSlot());
}

export const getHeadSlot = (): HeadSlot | undefined => getContext(KEY);
